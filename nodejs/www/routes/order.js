const express = require('express');
const router = express.Router();
const sql = require('mssql');
const moment = require('moment');

router.get('/', function(req, res, next) {
    res.setHeader('Content-Type', 'text/html');
    res.write("<title>YOUR NAME Grocery Order Processing</title>");
    res.write("<h1>Your Order Summary</h1>");

    (async function() {
        try {
            // Get customer id from the request
            let customerId = req.query.customerId;
            
            // Get product list from session
            let productList = false;
            if (req.session.productList && req.session.productList.length > 0) {
                productList = req.session.productList;
            }
            
            // VALIDATE: Shopping cart is not empty
            if (!productList || productList.length === 0) {
                res.write('<h2>Error: Your shopping cart is empty.</h2>');
                res.write('<a href="listprod">Continue Shopping</a>');
                res.end();
                return;
            }
            
            // VALIDATE: Customer id is a number
            if (!customerId || isNaN(customerId)) {
                res.write('<h2>Error: Invalid customer id. Customer id must be a number.</h2>');
                res.write('<a href="checkout">Go back to checkout</a>');
                res.end();
                return;
            }
            
            // Make connection and validate
            let pool = await sql.connect(dbConfig);
            
            // VALIDATE: Customer exists in database
            let customerCheck = await pool.request()
                .input('customerId', sql.Int, customerId)
                .query('SELECT customerId, firstName, lastName FROM customer WHERE customerId = @customerId');
            
            if (customerCheck.recordset.length === 0) {
                res.write('<h2>Error: Customer id ' + customerId + ' does not exist in the database.</h2>');
                res.write('<a href="checkout">Go back to checkout</a>');
                res.end();
                return;
            }
            
            let customer = customerCheck.recordset[0];
            
            // SAVE ORDER: Insert into OrderSummary and retrieve auto-generated orderId
            let orderDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
            let insertOrderQuery = `INSERT INTO ordersummary (orderDate, customerId, totalAmount) 
                                   OUTPUT INSERTED.orderId 
                                   VALUES (@orderDate, @customerId, 0)`;
            
            let orderResult = await pool.request()
                .input('orderDate', sql.DateTime, orderDate)
                .input('customerId', sql.Int, customerId)
                .query(insertOrderQuery);
            
            let orderId = orderResult.recordset[0].orderId;
            
            // INSERT PRODUCTS: Add each item to orderproduct table and calculate total
            let totalAmount = 0;
            
            for (let i = 0; i < productList.length; i++) {
                let product = productList[i];
                if (!product) {
                    continue;
                }
                // Use product.id, product.name, product.quantity, and product.price
                
                // Calculate item total
                let itemTotal = product.quantity * product.price;
                totalAmount += itemTotal;
                
                // Insert into orderproduct table
                let insertProductQuery = `INSERT INTO orderproduct (orderId, productId, quantity, price) 
                                         VALUES (@orderId, @productId, @quantity, @price)`;
                
                await pool.request()
                    .input('orderId', sql.Int, orderId)
                    .input('productId', sql.Int, product.id)
                    .input('quantity', sql.Int, product.quantity)
                    .input('price', sql.Decimal(10, 2), product.price)
                    .query(insertProductQuery);
            }
            
            // UPDATE TOTAL: Update total amount in ordersummary table
            let updateTotalQuery = `UPDATE ordersummary SET totalAmount = @totalAmount WHERE orderId = @orderId`;
            await pool.request()
                .input('totalAmount', sql.Decimal(10, 2), totalAmount)
                .input('orderId', sql.Int, orderId)
                .query(updateTotalQuery);
            
            // PRINT ORDER SUMMARY: Display all order information
            res.write('<h2>Order completed. Order reference number: ' + orderId + '</h2>');
            res.write('<h3>Shipping to customer: ' + customerId + ' (' + customer.firstName + ' ' + customer.lastName + ')</h3>');
            
            res.write('<table border="1">');
            res.write('<tr><th>Product Id</th><th>Product Name</th><th>Quantity</th><th>Price</th><th>Subtotal</th></tr>');
            
            for (let i = 0; i < productList.length; i++) {
                let product = productList[i];
                if (!product) {
                    continue;
                }
                
                let itemTotal = product.quantity * product.price;
                
                res.write('<tr>');
                res.write('<td>' + product.id + '</td>');
                res.write('<td>' + product.name + '</td>');
                res.write('<td>' + product.quantity + '</td>');
                res.write('<td>$' + product.price.toFixed(2) + '</td>');
                res.write('<td>$' + itemTotal.toFixed(2) + '</td>');
                res.write('</tr>');
            }
            
            res.write('<tr><td colspan="4" align="right"><strong>Order Total</strong></td>');
            res.write('<td><strong>$' + totalAmount.toFixed(2) + '</strong></td></tr>');
            res.write('</table>');
            
            // CLEAR CART: Clear the shopping cart session
            req.session.productList = [];
            
            res.write('<h3><a href="listprod">Continue Shopping</a></h3>');
            res.end();
            
        } catch(err) {
            console.dir(err);
            res.write('<p>Error processing order: ' + err + '</p>');
            res.end();
        }
    })();
});

module.exports = router;
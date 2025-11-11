const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    res.setHeader('Content-Type', 'text/html');
    res.write('<title>YOUR NAME Grocery Order List</title>');
    res.write('<h1>Order List</h1>');

    (async function() {
        try {
            // Create connection using global dbConfig from server.js
            let pool = await sql.connect(dbConfig);
            
            // Query to retrieve all order headers
            let orderQuery = "SELECT orderId, orderDate, customerId, totalAmount FROM ordersummary";
            let orderResults = await pool.request().query(orderQuery);
            
            // Loop through each order
            for (let i = 0; i < orderResults.recordset.length; i++) {
                let order = orderResults.recordset[i];
                
                // Format the total amount as currency
                let totalAmount = order.totalAmount;
                if (totalAmount != null) {
                    totalAmount = totalAmount.toFixed(2);
                }
                
                // Print order header information
                res.write('<table border="1"><tr><th colspan="2">Order Summary</th></tr>');
                res.write('<tr><td><strong>Order Id</strong></td><td>' + order.orderId + '</td></tr>');
                res.write('<tr><td><strong>Order Date</strong></td><td>' + order.orderDate + '</td></tr>');
                res.write('<tr><td><strong>Customer Id</strong></td><td>' + order.customerId + '</td></tr>');
                res.write('<tr><td><strong>Total Amount</strong></td><td>$' + totalAmount + '</td></tr>');
                res.write('</table>');
                
                // Query to retrieve products in this order
                let productQuery = `SELECT productId, quantity, price 
                                   FROM orderproduct 
                                   WHERE orderId = @orderId`;
                
                let productResults = await pool.request()
                    .input('orderId', sql.Int, order.orderId)
                    .query(productQuery);
                
                // Display products in a table
                res.write('<table border="1">');
                res.write('<tr><th>Product Id</th><th>Quantity</th><th>Price</th></tr>');
                
                for (let j = 0; j < productResults.recordset.length; j++) {
                    let product = productResults.recordset[j];
                    
                    // Format price as currency
                    let price = product.price;
                    if (price != null) {
                        price = price.toFixed(2);
                    }
                    
                    res.write('<tr>');
                    res.write('<td>' + product.productId + '</td>');
                    res.write('<td>' + product.quantity + '</td>');
                    res.write('<td>$' + price + '</td>');
                    res.write('</tr>');
                }
                
                res.write('</table>');
                res.write('<br>'); // Add spacing between orders
            }
            
            res.end();
        } catch(err) {
            console.dir(err);
            res.write('<p>Error: ' + err + '</p>');
            res.end();
        }
    })();
});

module.exports = router;
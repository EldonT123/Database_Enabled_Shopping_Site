const express = require('express');
const router = express.Router();
const sql = require('mssql');
const moment = require('moment');

router.get('/', function(req, res, next) {
    (async function() {
        try {
            let email = req.query.email;
            let password = req.query.password;

            // Check if cart has items (cart is now an object, not array)
            let productList = false;
            if (req.session.productList && Object.keys(req.session.productList).length > 0) {
                productList = req.session.productList;
            }

            let html = '<div class="card">';

            if (!productList) {
                html += '<h1 class="form-title">Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>Your shopping cart is empty.</p>';
                html += '</div>';
                html += '<a href="listprod" class="btn btn-primary">Continue Shopping</a>';
                html += '</div>';

                res.render('order', {
                    title: 'THE BEST Grocery - Order Processing',
                    content: html
                });
                return;
            }

            if (!email || !password) {
                html += '<h1 class="form-title">Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>Email and password are required.</p>';
                html += '</div>';
                html += '<a href="checkout" class="btn btn-primary">Go back to checkout</a>';
                html += '</div>';

                res.render('order', {
                    title: 'THE BEST Grocery - Order Processing',
                    content: html
                });
                return;
            }

            let pool = await sql.connect(dbConfig);

            // Look up customer by email
            let customerCheck = await pool.request()
                .input('email', sql.VarChar, email)
                .query('SELECT customerId, firstName, lastName, password FROM customer WHERE email = @email');

            if (customerCheck.recordset.length === 0) {
                html += '<h1 class="form-title">Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>No account found with that email address.</p>';
                html += '</div>';
                html += '<a href="checkout" class="btn btn-primary">Go back to checkout</a>';
                html += '</div>';

                res.render('order', {
                    title: 'THE BEST Grocery - Order Processing',
                    content: html
                });
                return;
            }

            let customer = customerCheck.recordset[0];

            // Verify password
            if (customer.password !== password) {
                html += '<h1 class="form-title">Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>Invalid password. Please try again.</p>';
                html += '</div>';
                html += '<a href="checkout" class="btn btn-primary">Go back to checkout</a>';
                html += '</div>';

                res.render('order', {
                    title: 'THE BEST Grocery - Order Processing',
                    content: html
                });
                return;
            }

            let orderDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
            let insertOrderQuery = `INSERT INTO ordersummary (orderDate, customerId, totalAmount)
                                   OUTPUT INSERTED.orderId
                                   VALUES (@orderDate, @customerId, 0)`;

            let orderResult = await pool.request()
                .input('orderDate', sql.DateTime, orderDate)
                .input('customerId', sql.Int, customer.customerId)
                .query(insertOrderQuery);

            let orderId = orderResult.recordset[0].orderId;

            let totalAmount = 0;

            // Iterate over object keys since productList is now an object
            for (let productId in productList) {
                let product = productList[productId];
                if (!product) {
                    continue;
                }

                let itemTotal = product.quantity * product.price;
                totalAmount += itemTotal;

                let insertProductQuery = `INSERT INTO orderproduct (orderId, productId, quantity, price)
                                         VALUES (@orderId, @productId, @quantity, @price)`;

                await pool.request()
                    .input('orderId', sql.Int, orderId)
                    .input('productId', sql.Int, product.id)
                    .input('quantity', sql.Int, product.quantity)
                    .input('price', sql.Decimal(10, 2), product.price)
                    .query(insertProductQuery);
            }

            let updateTotalQuery = `UPDATE ordersummary SET totalAmount = @totalAmount WHERE orderId = @orderId`;
            await pool.request()
                .input('totalAmount', sql.Decimal(10, 2), totalAmount)
                .input('orderId', sql.Int, orderId)
                .query(updateTotalQuery);

            // Clear the cart after successful order
            req.session.productList = {};

            res.redirect('/ship?orderId=' + orderId);

        } catch(err) {
            console.dir(err);
            let html = '<div class="card">';
            html += '<h1 class="form-title">Error</h1>';
            html += '<div class="alert alert-error">';
            html += '<p>Error processing order: ' + err + '</p>';
            html += '</div>';
            html += '</div>';

            res.render('order', {
                title: 'THE BEST Grocery - Order Processing',
                content: html
            });
        }
    })();
});

module.exports = router;
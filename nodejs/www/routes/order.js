const express = require('express');
const router = express.Router();
const sql = require('mssql');
const moment = require('moment');

router.get('/', function(req, res, next) {
    (async function() {
        try {
            let customerId = req.query.customerId;
            let password = req.query.password;

            let productList = false;
            if (req.session.productList && req.session.productList.length > 0) {
                productList = req.session.productList;
            }

            let html = '<div class="card">';

            if (!productList || productList.length === 0) {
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

            if (!customerId || isNaN(customerId)) {
                html += '<h1 class="form-title">Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>Invalid customer id. Customer id must be a number.</p>';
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

            let customerCheck = await pool.request()
                .input('customerId', sql.Int, customerId)
                .query('SELECT customerId, firstName, lastName, password FROM customer WHERE customerId = @customerId');

            if (customerCheck.recordset.length === 0) {
                html += '<h1 class="form-title">Error</h1>';
                html += '<div class="alert alert-error">';
                html += '<p>Customer id ' + customerId + ' does not exist in the database.</p>';
                html += '</div>';
                html += '<a href="checkout" class="btn btn-primary">Go back to checkout</a>';
                html += '</div>';

                res.render('order', {
                    title: 'YOUR NAME Grocery - Order Processing',
                    content: html
                });
                return;
            }

            let customer = customerCheck.recordset[0];

            if (!password || customer.password !== password) {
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
                .input('customerId', sql.Int, customerId)
                .query(insertOrderQuery);

            let orderId = orderResult.recordset[0].orderId;

            let totalAmount = 0;

            for (let i = 0; i < productList.length; i++) {
                let product = productList[i];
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

            html += '<h1 class="form-title">Your Order Summary</h1>';

            html += '<div class="alert alert-success">';
            html += '<p>Order completed. Order reference number: <strong>#' + orderId + '</strong></p>';
            html += '</div>';

            html += '<div class="info-box">';
            html += '<h3>Shipping to customer: ' + customerId + ' (' + customer.firstName + ' ' + customer.lastName + ')</h3>';
            html += '</div>';

            html += '<div class="table-container">';
            html += '<table class="styled-table">';
            html += '<thead><tr>';
            html += '<th>Product Id</th>';
            html += '<th>Product Name</th>';
            html += '<th class="text-center">Quantity</th>';
            html += '<th class="text-right">Price</th>';
            html += '<th class="text-right">Subtotal</th>';
            html += '</tr></thead>';
            html += '<tbody>';

            for (let i = 0; i < productList.length; i++) {
                let product = productList[i];
                if (!product) {
                    continue;
                }

                let itemTotal = product.quantity * product.price;

                html += '<tr>';
                html += '<td>' + product.id + '</td>';
                html += '<td>' + product.name + '</td>';
                html += '<td class="text-center">' + product.quantity + '</td>';
                html += '<td class="text-right">$' + Number(product.price).toFixed(2) + '</td>';
                html += '<td class="text-right font-weight-bold">$' + itemTotal.toFixed(2) + '</td>';
                html += '</tr>';
            }

            html += '</tbody>';
            html += '<tfoot><tr class="table-footer">';
            html += '<td colspan="4" class="text-right">Order Total</td>';
            html += '<td class="text-right">$' + totalAmount.toFixed(2) + '</td>';
            html += '</tr></tfoot>';
            html += '</table>';
            html += '</div>';

            req.session.productList = [];

            html += '<div class="centered-actions">';
            html += '<a href="listprod" class="btn btn-primary">Continue Shopping</a>';
            html += '</div>';

            html += '</div>';

            res.render('order', {
                title: 'THE BEST Grocery - Order Processing',
                content: html
            });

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

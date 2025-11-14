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

            let html = '<div style="background: white; border-radius: 20px; padding: 40px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">';

            if (!productList || productList.length === 0) {
                html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Error</h1>';
                html += '<div style="background: #fed7d7; border-left: 4px solid #f56565; padding: 20px; border-radius: 8px; margin-bottom: 30px;">';
                html += '<p style="color: #c53030; font-weight: 600; margin: 0;">Your shopping cart is empty.</p>';
                html += '</div>';
                html += '<a href="listprod" class="btn btn-primary" style="display: inline-block;">Continue Shopping</a>';
                html += '</div>';

                res.render('order', {
                    title: 'THE BEST Grocery - Order Processing',
                    content: html
                });
                return;
            }

            if (!customerId || isNaN(customerId)) {
                html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Error</h1>';
                html += '<div style="background: #fed7d7; border-left: 4px solid #f56565; padding: 20px; border-radius: 8px; margin-bottom: 30px;">';
                html += '<p style="color: #c53030; font-weight: 600; margin: 0;">Invalid customer id. Customer id must be a number.</p>';
                html += '</div>';
                html += '<a href="checkout" class="btn btn-primary" style="display: inline-block;">Go back to checkout</a>';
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
                html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Error</h1>';
                html += '<div style="background: #fed7d7; border-left: 4px solid #f56565; padding: 20px; border-radius: 8px; margin-bottom: 30px;">';
                html += '<p style="color: #c53030; font-weight: 600; margin: 0;">Customer id ' + customerId + ' does not exist in the database.</p>';
                html += '</div>';
                html += '<a href="checkout" class="btn btn-primary" style="display: inline-block;">Go back to checkout</a>';
                html += '</div>';

                res.render('order', {
                    title: 'YOUR NAME Grocery - Order Processing',
                    content: html
                });
                return;
            }

            let customer = customerCheck.recordset[0];

            if (!password || customer.password !== password) {
                html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Error</h1>';
                html += '<div style="background: #fed7d7; border-left: 4px solid #f56565; padding: 20px; border-radius: 8px; margin-bottom: 30px;">';
                html += '<p style="color: #c53030; font-weight: 600; margin: 0;">Invalid password. Please try again.</p>';
                html += '</div>';
                html += '<a href="checkout" class="btn btn-primary" style="display: inline-block;">Go back to checkout</a>';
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

            html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Your Order Summary</h1>';

            html += '<div style="background: #c6f6d5; border-left: 4px solid #48bb78; padding: 20px; border-radius: 8px; margin-bottom: 30px;">';
            html += '<p style="color: #22543d; font-weight: 600; margin: 0;">Order completed. Order reference number: <strong>#' + orderId + '</strong></p>';
            html += '</div>';

            html += '<div style="background: #f7fafc; padding: 20px; border-radius: 10px; margin-bottom: 30px;">';
            html += '<h3 style="color: #2d3748; margin: 0;">Shipping to customer: ' + customerId + ' (' + customer.firstName + ' ' + customer.lastName + ')</h3>';
            html += '</div>';

            html += '<div style="overflow-x: auto;">';
            html += '<table style="width: 100%; border-collapse: collapse; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">';
            html += '<tr style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">';
            html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Product Id</th>';
            html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Product Name</th>';
            html += '<th style="padding: 15px; text-align: center; font-weight: 600;">Quantity</th>';
            html += '<th style="padding: 15px; text-align: right; font-weight: 600;">Price</th>';
            html += '<th style="padding: 15px; text-align: right; font-weight: 600;">Subtotal</th>';
            html += '</tr>';

            for (let i = 0; i < productList.length; i++) {
                let product = productList[i];
                if (!product) {
                    continue;
                }

                let itemTotal = product.quantity * product.price;

                let rowStyle = i % 2 === 0 ? 'background: #f7fafc;' : 'background: white;';
                html += '<tr style="' + rowStyle + '">';
                html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0;">' + product.id + '</td>';
                html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0;">' + product.name + '</td>';
                html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0; text-align: center;">' + product.quantity + '</td>';
                html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0; text-align: right;">$' + Number(product.price).toFixed(2) + '</td>';
                html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0; text-align: right; font-weight: 600;">$' + itemTotal.toFixed(2) + '</td>';
                html += '</tr>';
            }

            html += '<tr style="background: #2d3748; color: white;">';
            html += '<td colspan="4" style="padding: 15px; text-align: right; font-weight: 700; font-size: 1.1rem;">Order Total</td>';
            html += '<td style="padding: 15px; text-align: right; font-weight: 700; font-size: 1.1rem;">$' + totalAmount.toFixed(2) + '</td>';
            html += '</tr>';
            html += '</table>';
            html += '</div>';

            req.session.productList = [];

            html += '<div style="text-align: center; margin-top: 40px;">';
            html += '<a href="listprod" class="btn btn-primary" style="display: inline-block;">Continue Shopping</a>';
            html += '</div>';

            html += '</div>';

            res.render('order', {
                title: 'THE BEST Grocery - Order Processing',
                content: html
            });

        } catch(err) {
            console.dir(err);
            let html = '<div style="background: white; border-radius: 20px; padding: 40px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">';
            html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Error</h1>';
            html += '<div style="background: #fed7d7; border-left: 4px solid #f56565; padding: 20px; border-radius: 8px;">';
            html += '<p style="color: #c53030; font-weight: 600; margin: 0;">Error processing order: ' + err + '</p>';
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

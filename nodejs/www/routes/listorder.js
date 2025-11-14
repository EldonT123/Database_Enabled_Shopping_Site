const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);

            let orderQuery = "SELECT orderId, orderDate, customerId, totalAmount FROM ordersummary";
            let orderResults = await pool.request().query(orderQuery);

            let html = '<div style="background: white; border-radius: 20px; padding: 40px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">';
            html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Order List</h1>';

            if (orderResults.recordset.length === 0) {
                html += '<h2 style="color: #718096; text-align: center; margin-top: 40px;">No orders found.</h2>';
            } else {
                for (let i = 0; i < orderResults.recordset.length; i++) {
                    let order = orderResults.recordset[i];

                    let customerNameQuery = "SELECT firstName, lastName FROM customer WHERE customerId = @customerId";
                    let nameResults = await pool.request().input('customerId', sql.Int, order.customerId).query(customerNameQuery);
                    let customerName = nameResults.recordset[0].firstName + " " + nameResults.recordset[0].lastName;

                    let totalAmount = order.totalAmount;
                    if (totalAmount != null) {
                        totalAmount = totalAmount.toFixed(2);
                    }

                    html += '<div style="margin-bottom: 30px; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);">';
                    html += '<table style="width: 100%; border-collapse: collapse;">';
                    html += '<tr style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;"><th colspan="2" style="padding: 15px; text-align: left; font-size: 1.1rem;">Order Summary</th></tr>';
                    html += '<tr style="background: #f7fafc;"><td style="padding: 12px; font-weight: 600; width: 40%;">Order Id</td><td style="padding: 12px;">' + order.orderId + '</td></tr>';
                    html += '<tr style="background: white;"><td style="padding: 12px; font-weight: 600;">Order Date</td><td style="padding: 12px;">' + order.orderDate + '</td></tr>';
                    html += '<tr style="background: #f7fafc;"><td style="padding: 12px; font-weight: 600;">Customer Id</td><td style="padding: 12px;">' + order.customerId + '</td></tr>';
                    html += '<tr style="background: #f7fafc;"><td style="padding: 12px; font-weight: 600;">Customer Name</td><td style="padding: 12px;">' + customerName + '</td></tr>';
                    html += '<tr style="background: white;"><td style="padding: 12px; font-weight: 600;">Total Amount</td><td style="padding: 12px; font-weight: 700; color: #667eea; font-size: 1.1rem;">$' + totalAmount + '</td></tr>';
                    html += '</table>';

                    let productQuery = `SELECT op.productId, op.quantity, op.price, c.categoryName
                                       FROM orderproduct op
                                       JOIN product p ON op.productId = p.productId
                                       JOIN category c ON p.categoryId = c.categoryId
                                       WHERE op.orderId = @orderId`;

                    let productResults = await pool.request()
                        .input('orderId', sql.Int, order.orderId)
                        .query(productQuery);

                    html += '<table style="width: 100%; border-collapse: collapse; margin-top: 1px;">';
                    html += '<tr style="background: #2d3748; color: white;">';
                    html += '<th style="padding: 12px; text-align: left;">Product Id</th>';
                    html += '<th style="padding: 12px; text-align: left;">Quantity</th>';
                    html += '<th style="padding: 12px; text-align: left;">Price</th>';
                    html += '<th style="padding: 12px; text-align: left;">Category</th>';
                    html += '</tr>';

                    for (let j = 0; j < productResults.recordset.length; j++) {
                        let product = productResults.recordset[j];

                        let price = product.price;
                        if (price != null) {
                            price = price.toFixed(2);
                        }

                        let rowStyle = j % 2 === 0 ? 'background: #f7fafc;' : 'background: white;';
                        html += '<tr style="' + rowStyle + '">';
                        html += '<td style="padding: 12px;">' + product.productId + '</td>';
                        html += '<td style="padding: 12px;">' + product.quantity + '</td>';
                        html += '<td style="padding: 12px; font-weight: 600;">$' + price + '</td>';
                        html += '<td style="padding: 12px;">' + product.categoryName + '</td>';
                        html += '</tr>';
                    }

                    html += '</table>';
                    html += '</div>';
                }
            }

            html += '</div>';

            res.render('listorder', {
                title: 'THE BEST Grocery - Orders',
                content: html
            });
        } catch(err) {
            console.dir(err);
            res.render('listorder', {
                title: 'THE BEST Grocery - Orders',
                content: '<p style="color: red;">Error: ' + err + '</p>'
            });
        }
    })();
});

module.exports = router;

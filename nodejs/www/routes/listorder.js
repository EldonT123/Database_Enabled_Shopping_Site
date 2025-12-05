const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);

            let orderQuery = `SELECT orderId, orderDate, customerId, totalAmount, 
                             shiptoAddress, shiptoCity, shiptoState, shiptoPostalCode, shiptoCountry 
                             FROM ordersummary 
                             ORDER BY orderDate DESC`;
            let orderResults = await pool.request().query(orderQuery);

            let html = '<div class="card">';
            html += '<h1 class="form-title">Order List</h1>';

            if (orderResults.recordset.length === 0) {
                html += '<h2 class="empty-message">No orders found.</h2>';
            } else {
                for (let i = 0; i < orderResults.recordset.length; i++) {
                    let order = orderResults.recordset[i];

                    let customerNameQuery = `SELECT firstName, lastName, address, city, state, postalCode, country 
                                           FROM customer 
                                           WHERE customerId = @customerId`;
                    let nameResults = await pool.request()
                        .input('customerId', sql.Int, order.customerId)
                        .query(customerNameQuery);
                    
                    let customer = nameResults.recordset[0];
                    let customerName = customer.firstName + " " + customer.lastName;
                    
                    // Use order's shipTo address if available, otherwise customer's address
                    let shipAddress = order.shiptoAddress || customer.address;
                    let shipCity = order.shiptoCity || customer.city;
                    let shipState = order.shiptoState || customer.state;
                    let shipPostalCode = order.shiptoPostalCode || customer.postalCode;
                    let shipCountry = order.shiptoCountry || customer.country;

                    let totalAmount = order.totalAmount;
                    if (totalAmount != null) {
                        totalAmount = totalAmount.toFixed(2);
                    }

                    html += '<div class="order-card">';
                    html += '<table class="order-summary-table">';
                    html += '<tr class="summary-header"><th colspan="2">Order Summary</th></tr>';
                    html += '<tr><td class="label">Order Id</td><td>' + order.orderId + '</td></tr>';
                    html += '<tr><td class="label">Order Date</td><td>' + order.orderDate + '</td></tr>';
                    html += '<tr><td class="label">Customer Id</td><td>' + order.customerId + '</td></tr>';
                    html += '<tr><td class="label">Customer Name</td><td>' + customerName + '</td></tr>';
                    html += '<tr><td class="label">Total Amount</td><td class="total-amount">$' + totalAmount + '</td></tr>';
                    html += '<tr><td class="label">Shipping Address</td><td>' + shipAddress + '<br>' + 
                            shipCity + ', ' + shipState + ' ' + shipPostalCode + '<br>' + shipCountry + '</td></tr>';
                    html += '</table>';

                    let productQuery = `SELECT op.productId, op.quantity, op.price, p.productName, c.categoryName
                                       FROM orderproduct op
                                       JOIN product p ON op.productId = p.productId
                                       JOIN category c ON p.categoryId = c.categoryId
                                       WHERE op.orderId = @orderId`;

                    let productResults = await pool.request()
                        .input('orderId', sql.Int, order.orderId)
                        .query(productQuery);

                    html += '<table class="order-items-table">';
                    html += '<tr class="items-header">';
                    html += '<th>Product Id</th>';
                    html += '<th>Product Name</th>';
                    html += '<th>Quantity</th>';
                    html += '<th>Price</th>';
                    html += '<th>Category</th>';
                    html += '</tr>';

                    for (let j = 0; j < productResults.recordset.length; j++) {
                        let product = productResults.recordset[j];

                        let price = product.price;
                        if (price != null) {
                            price = price.toFixed(2);
                        }

                        html += '<tr>';
                        html += '<td>' + product.productId + '</td>';
                        html += '<td>' + product.productName + '</td>';
                        html += '<td>' + product.quantity + '</td>';
                        html += '<td class="price">$' + price + '</td>';
                        html += '<td>' + product.categoryName + '</td>';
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
            let html = '<div class="card">';
            html += '<div class="alert alert-error">';
            html += '<p>Error: ' + err + '</p>';
            html += '</div>';
            html += '</div>';
            res.render('listorder', {
                title: 'THE BEST Grocery - Orders',
                content: html
            });
        }
    })();
});

module.exports = router;
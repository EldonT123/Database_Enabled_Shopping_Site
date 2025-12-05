const express = require('express');
const router = express.Router();
const auth = require('../auth');
const sql = require('mssql');

router.get('/', function(req, res, next) {
    if (!auth.checkAuthentication(req, res)) {
        return;
    }
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            // Get customer information including shipping address
            let customerResult = await pool.request()
                .input('userid', sql.VarChar, req.session.authenticatedUser)
                .query(`SELECT customerId, firstName, lastName, address, city, state, postalCode, country 
                        FROM customer 
                        WHERE userid = @userid`);
            
            if (customerResult.recordset.length === 0) {
                return renderError(res, 'Customer not found.');
            }
            
            let customer = customerResult.recordset[0];
            let customerId = customer.customerId;
            let customerName = customer.firstName + ' ' + customer.lastName;
            
            // Get all orders for this customer
            let ordersResult = await pool.request()
                .input('customerId', sql.Int, customerId)
                .query(`SELECT orderId, orderDate, totalAmount, shiptoAddress, shiptoCity, shiptoState, shiptoPostalCode, shiptoCountry
                        FROM ordersummary 
                        WHERE customerId = @customerId 
                        ORDER BY orderDate DESC`);
            
            let html = '<div class="card">';
            html += '<h1 class="form-title">My Orders</h1>';
            
            if (ordersResult.recordset.length === 0) {
                html += '<h2 class="empty-message">You have not placed any orders yet.</h2>';
                html += '<div style="text-align: center; margin-top: 20px;">';
                html += '<a href="/listprod" class="btn btn-primary">Start Shopping</a>';
                html += '</div>';
            } else {
                for (let i = 0; i < ordersResult.recordset.length; i++) {
                    let order = ordersResult.recordset[i];
                    
                    let totalAmount = order.totalAmount;
                    if (totalAmount != null) {
                        totalAmount = totalAmount.toFixed(2);
                    }
                    
                    // Determine shipping address (use order's shipTo if available, otherwise customer's address)
                    let shipAddress = order.shiptoAddress || customer.address;
                    let shipCity = order.shiptoCity || customer.city;
                    let shipState = order.shiptoState || customer.state;
                    let shipPostalCode = order.shiptoPostalCode || customer.postalCode;
                    let shipCountry = order.shiptoCountry || customer.country;
                    
                    html += '<div class="order-card">';
                    html += '<table class="order-summary-table">';
                    html += '<tr class="summary-header"><th colspan="2">Order Summary</th></tr>';
                    html += '<tr><td class="label">Order Id</td><td>' + order.orderId + '</td></tr>';
                    html += '<tr><td class="label">Order Date</td><td>' + order.orderDate + '</td></tr>';
                    html += '<tr><td class="label">Customer Name</td><td>' + customerName + '</td></tr>';
                    html += '<tr><td class="label">Total Amount</td><td class="total-amount">$' + totalAmount + '</td></tr>';
                    html += '<tr><td class="label">Shipping Address</td><td>' + shipAddress + '<br>' + 
                            shipCity + ', ' + shipState + ' ' + shipPostalCode + '<br>' + shipCountry + '</td></tr>';
                    html += '</table>';
                    
                    // Get products for this order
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
                
                html += '<div style="text-align: center; margin-top: 20px;">';
                html += '<a href="/listprod" class="btn btn-primary">Continue Shopping</a>';
                html += '</div>';
            }
            
            html += '</div>';
            
            res.render('userorders', {
                title: 'THE BEST Grocery - My Orders',
                content: html
            });
        } catch(err) {
            console.error('Error loading orders:', err);
            renderError(res, 'Error loading your orders.');
        }
    })();
});

function renderError(res, message) {
    let html = '<div class="card">';
    html += '<h1 class="form-title">Error</h1>';
    html += '<div class="alert alert-error">';
    html += '<p>' + message + '</p>';
    html += '</div>';
    html += '<a href="/" class="btn btn-primary">Return Home</a>';
    html += '</div>';
    
    res.render('userorders', {
        title: 'THE BEST Grocery - Error',
        content: html
    });
}

module.exports = router;
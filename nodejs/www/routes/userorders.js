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
            
            // Get customer ID from userid
            let customerResult = await pool.request()
                .input('userid', sql.VarChar, req.session.authenticatedUser)
                .query('SELECT customerId FROM customer WHERE userid = @userid');
            
            if (customerResult.recordset.length === 0) {
                return renderError(res, 'Customer not found.');
            }
            
            let customerId = customerResult.recordset[0].customerId;
            
            // Get all orders for this customer
            let ordersResult = await pool.request()
                .input('customerId', sql.Int, customerId)
                .query(`SELECT orderId, orderDate, totalAmount 
                        FROM ordersummary 
                        WHERE customerId = @customerId 
                        ORDER BY orderDate DESC`);
            
            let html = '<div class="card">';
            html += '<h1 class="form-title">My Orders</h1>';
            
            if (ordersResult.recordset.length === 0) {
                html += '<p>You have not placed any orders yet.</p>';
                html += '<a href="/listprod" class="btn btn-primary">Start Shopping</a>';
            } else {
                html += '<div class="table-container">';
                html += '<table class="styled-table">';
                html += '<thead><tr>';
                html += '<th>Order ID</th>';
                html += '<th>Order Date</th>';
                html += '<th class="text-right">Total Amount</th>';
                html += '<th>Details</th>';
                html += '</tr></thead>';
                html += '<tbody>';
                
                for (let i = 0; i < ordersResult.recordset.length; i++) {
                    let order = ordersResult.recordset[i];
                    let orderDate = new Date(order.orderDate).toLocaleDateString();
                    let total = order.totalAmount ? Number(order.totalAmount).toFixed(2) : '0.00';
                    
                    html += '<tr>';
                    html += '<td>' + order.orderId + '</td>';
                    html += '<td>' + orderDate + '</td>';
                    html += '<td class="text-right price-text">$' + total + '</td>';
                    html += '<td><a href="/order?id=' + order.orderId + '" class="btn-link">View</a></td>';
                    html += '</tr>';
                }
                
                html += '</tbody>';
                html += '</table>';
                html += '</div>';
                
                html += '<div class="action-buttons">';
                html += '<a href="/listprod" class="btn btn-primary">Continue Shopping</a>';
                html += '</div>';
            }
            
            html += '</div>';
            
            res.render('userorders', {
                title: 'My Orders',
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
        title: 'Error',
        content: html
    });
}

module.exports = router;
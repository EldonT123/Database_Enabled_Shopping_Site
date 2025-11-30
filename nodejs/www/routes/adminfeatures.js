const express = require('express');
const router = express.Router();
const auth = require('../auth');
const sql = require('mssql');

// List all customers
router.get('/customers', function(req, res, next) {
    if (!auth.checkAuthentication(req, res)) {
        return;
    }
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            let result = await pool.request()
                .query(`SELECT customerId, firstName, lastName, email, phonenum, address, city, state, postalCode, country
                        FROM customer
                        ORDER BY firstName, lastName`);
            
            let html = '<div class="card">';
            html += '<h1 class="form-title">Customer List</h1>';
            
            if (result.recordset.length === 0) {
                html += '<p>No customers found.</p>';
            } else {
                html += '<div class="table-container">';
                html += '<table class="styled-table">';
                html += '<thead><tr>';
                html += '<th>Name</th>';
                html += '<th>Email</th>';
                html += '<th>Phone</th>';
                html += '<th>Address</th>';
                html += '<th>City</th>';
                html += '<th>State</th>';
                html += '<th>Postal Code</th>';
                html += '<th>Country</th>';
                html += '</tr></thead>';
                html += '<tbody>';
                
                for (let i = 0; i < result.recordset.length; i++) {
                    let customer = result.recordset[i];
                    html += '<tr>';
                    html += '<td>' + (customer.firstName || '') + ' ' + (customer.lastName || '') + '</td>';
                    html += '<td>' + (customer.email || '') + '</td>';
                    html += '<td>' + (customer.phonenum || '') + '</td>';
                    html += '<td>' + (customer.address || '') + '</td>';
                    html += '<td>' + (customer.city || '') + '</td>';
                    html += '<td>' + (customer.state || '') + '</td>';
                    html += '<td>' + (customer.postalCode || '') + '</td>';
                    html += '<td>' + (customer.country || '') + '</td>';
                    html += '</tr>';
                }
                
                html += '</tbody>';
                html += '</table>';
                html += '</div>';
            }
            
            html += '<div class="action-buttons">';
            html += '<a href="/admin" class="btn btn-primary">Back to Admin</a>';
            html += '</div>';
            
            html += '</div>';
            
            res.render('admin', {
                title: 'Customer List - Admin',
                content: html
            });
        } catch(err) {
            console.error('Error fetching customers:', err);
            renderError(res, 'Error loading customer list.');
        }
    })();
});

// Sales report with graph
router.get('/salesreport', function(req, res, next) {
    if (!auth.checkAuthentication(req, res)) {
        return;
    }
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            // Get daily sales data
            let dailySalesResult = await pool.request()
                .query(`SELECT CAST(orderDate AS DATE) as orderDay,
                               COUNT(*) as orderCount,
                               SUM(totalAmount) as dailyTotal
                        FROM ordersummary
                        WHERE orderDate IS NOT NULL
                        GROUP BY CAST(orderDate AS DATE)
                        ORDER BY orderDay DESC`);
            
            // Get total statistics
            let statsResult = await pool.request()
                .query(`SELECT COUNT(DISTINCT orderId) as totalOrders,
                               SUM(totalAmount) as totalRevenue,
                               AVG(totalAmount) as avgOrderValue
                        FROM ordersummary
                        WHERE orderDate IS NOT NULL`);
            
            let stats = statsResult.recordset[0];
            let totalOrders = stats.totalOrders || 0;
            let totalRevenue = stats.totalRevenue ? Number(stats.totalRevenue).toFixed(2) : '0.00';
            let avgOrderValue = stats.avgOrderValue ? Number(stats.avgOrderValue).toFixed(2) : '0.00';
            
            let html = '<div class="card">';
            html += '<h1 class="form-title">Sales Report</h1>';
            
            html += '<div class="stats-summary">';
            html += '<div class="stat-box">';
            html += '<h3>Total Orders</h3>';
            html += '<p class="stat-value">' + totalOrders + '</p>';
            html += '</div>';
            html += '<div class="stat-box">';
            html += '<h3>Total Revenue</h3>';
            html += '<p class="stat-value">$' + totalRevenue + '</p>';
            html += '</div>';
            html += '<div class="stat-box">';
            html += '<h3>Average Order Value</h3>';
            html += '<p class="stat-value">$' + avgOrderValue + '</p>';
            html += '</div>';
            html += '</div>';
            
            // Chart data
            let chartData = {
                labels: [],
                data: []
            };
            
            for (let i = 0; i < dailySalesResult.recordset.length; i++) {
                let row = dailySalesResult.recordset[i];
                let date = new Date(row.orderDay).toISOString().split('T')[0];
                chartData.labels.push(date);
                chartData.data.push(Number(row.dailyTotal).toFixed(2));
            }
            
            html += '<div style="position: relative; width: 100%; height: 400px; margin: 30px 0;">';
            html += '<canvas id="salesChart"></canvas>';
            html += '</div>';
            
            html += '<div class="table-container">';
            html += '<table class="styled-table">';
            html += '<thead><tr>';
            html += '<th>Order Date</th>';
            html += '<th class="text-center">Order Count</th>';
            html += '<th class="text-right">Daily Total</th>';
            html += '</tr></thead>';
            html += '<tbody>';
            
            for (let i = 0; i < dailySalesResult.recordset.length; i++) {
                let row = dailySalesResult.recordset[i];
                let date = new Date(row.orderDay).toLocaleDateString();
                let total = Number(row.dailyTotal).toFixed(2);
                
                html += '<tr>';
                html += '<td>' + date + '</td>';
                html += '<td class="text-center">' + row.orderCount + '</td>';
                html += '<td class="text-right price-text">$' + total + '</td>';
                html += '</tr>';
            }
            
            html += '</tbody>';
            html += '</table>';
            html += '</div>';
            
            html += '<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/3.9.1/chart.min.js"></script>';
            html += '<script>';
            html += 'const ctx = document.getElementById("salesChart").getContext("2d");';
            html += 'const chartLabels = ' + JSON.stringify(chartData.labels.reverse()) + ';';
            html += 'const chartDataPoints = ' + JSON.stringify(chartData.data.reverse()) + ';';
            html += 'new Chart(ctx, {';
            html += '  type: "bar",';
            html += '  data: {';
            html += '    labels: chartLabels,';
            html += '    datasets: [{';
            html += '      label: "Daily Sales ($)",';
            html += '      data: chartDataPoints,';
            html += '      backgroundColor: "rgba(102, 126, 234, 0.6)",';
            html += '      borderColor: "rgba(102, 126, 234, 1)",';
            html += '      borderWidth: 1';
            html += '    }]';
            html += '  },';
            html += '  options: {';
            html += '    responsive: true,';
            html += '    maintainAspectRatio: false,';
            html += '    scales: {';
            html += '      y: {';
            html += '        beginAtZero: true';
            html += '      }';
            html += '    },';
            html += '    plugins: {';
            html += '      legend: {';
            html += '        display: true';
            html += '      }';
            html += '    }';
            html += '  }';
            html += '});';
            html += '</script>';
            
            html += '<div class="action-buttons">';
            html += '<a href="/admin" class="btn btn-primary">Back to Admin</a>';
            html += '</div>';
            
            html += '</div>';
            
            res.render('admin', {
                title: 'Sales Report - Admin',
                content: html
            });
        } catch(err) {
            console.error('Error fetching sales report:', err);
            renderError(res, 'Error loading sales report.');
        }
    })();
});

function renderError(res, message) {
    let html = '<div class="card">';
    html += '<h1 class="form-title">Error</h1>';
    html += '<div class="alert alert-error">';
    html += '<p>' + message + '</p>';
    html += '</div>';
    html += '<a href="/admin" class="btn btn-primary">Back to Admin</a>';
    html += '</div>';
    
    res.render('admin', {
        title: 'Error - Admin',
        content: html
    });
}

module.exports = router;
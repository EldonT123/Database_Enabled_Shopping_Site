const express = require('express');
const router = express.Router();

router.get('/', function(req, res, next) {
    let html = '<div class="card">';
    html += '<h1 class="form-title">Checkout</h1>';
    
    html += '<div class="alert alert-info">';
    html += '<p>Please enter your email and password to complete your purchase.</p>';
    html += '</div>';
    
    html += '<form method="GET" action="/order">';
    
    html += '<div class="form-group">';
    html += '<label for="email">Email:</label>';
    html += '<input type="email" id="email" name="email" class="form-input" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="password">Password:</label>';
    html += '<input type="password" id="password" name="password" class="form-input" required>';
    html += '</div>';
    
    html += '<div class="button-group-form">';
    html += '<button type="submit" class="btn btn-primary">Complete Order</button>';
    html += '<a href="showcart" class="btn btn-reset">Back to Cart</a>';
    html += '</div>';
    
    html += '</form>';
    html += '</div>';
    
    res.render('checkout', {
        title: 'THE BEST Grocery - Checkout',
        content: html
    });
});

module.exports = router;
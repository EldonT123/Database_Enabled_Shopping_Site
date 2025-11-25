const express = require('express');
const router = express.Router();

router.get('/', function(req, res, next) {
    let html = '<div class="form-container">';
    html += '<h1 class="form-title">Checkout</h1>';
    html += '<p class="form-subtitle">Enter your credentials to complete the transaction</p>';

    html += '<form method="get" action="order">';
    html += '<div class="form-group">';
    html += '<label class="form-label">Customer ID</label>';
    html += '<input type="text" name="customerId" placeholder="Enter your customer ID" class="form-input">';
    html += '</div>';
    html += '<div class="form-group">';
    html += '<label class="form-label">Password</label>';
    html += '<input type="password" name="password" placeholder="Enter your password" class="form-input">';
    html += '</div>';
    html += '<div class="button-group-form">';
    html += '<button type="submit" class="btn btn-primary">Submit Order</button>';
    html += '<button type="reset" class="btn btn-reset">Reset</button>';
    html += '</div>';
    html += '</form>';

    html += '<div class="form-link">';
    html += '<a href="showcart">Back to Cart</a>';
    html += '</div>';

    html += '</div>';

    res.render('checkout', {
        title: 'Grocery CheckOut Line',
        content: html
    });
});

module.exports = router;

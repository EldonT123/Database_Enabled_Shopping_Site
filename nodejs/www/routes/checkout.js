const express = require('express');
const router = express.Router();

router.get('/', function(req, res, next) {
    let html = '<div style="background: white; border-radius: 20px; padding: 60px 40px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3); max-width: 600px; margin: 40px auto;">';
    html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 20px; text-align: center;">Checkout</h1>';
    html += '<p style="color: #718096; font-size: 1.1rem; margin-bottom: 40px; text-align: center;">Enter your credentials to complete the transaction</p>';

    html += '<form method="get" action="order">';
    html += '<div style="margin-bottom: 20px;">';
    html += '<label style="display: block; color: #2d3748; font-weight: 600; margin-bottom: 10px;">Customer ID</label>';
    html += '<input type="text" name="customerId" placeholder="Enter your customer ID" style="width: 100%; padding: 15px 20px; border: 2px solid #e2e8f0; border-radius: 10px; font-size: 1rem; outline: none; transition: border-color 0.3s;">';
    html += '</div>';
    html += '<div style="margin-bottom: 20px;">';
    html += '<label style="display: block; color: #2d3748; font-weight: 600; margin-bottom: 10px;">Password</label>';
    html += '<input type="password" name="password" placeholder="Enter your password" style="width: 100%; padding: 15px 20px; border: 2px solid #e2e8f0; border-radius: 10px; font-size: 1rem; outline: none; transition: border-color 0.3s;">';
    html += '</div>';
    html += '<div style="display: flex; gap: 15px; margin-top: 30px;">';
    html += '<button type="submit" style="flex: 1; padding: 15px 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 50px; font-size: 1.1rem; font-weight: 600; cursor: pointer; transition: all 0.3s;">Submit Order</button>';
    html += '<button type="reset" style="padding: 15px 30px; background: #e2e8f0; color: #2d3748; border: none; border-radius: 50px; font-size: 1.1rem; font-weight: 600; cursor: pointer; transition: all 0.3s;">Reset</button>';
    html += '</div>';
    html += '</form>';

    html += '<div style="text-align: center; margin-top: 30px;">';
    html += '<a href="showcart" style="color: #667eea; text-decoration: none; font-weight: 600;">Back to Cart</a>';
    html += '</div>';

    html += '</div>';

    res.render('checkout', {
        title: 'Grocery CheckOut Line',
        content: html
    });
});

module.exports = router;

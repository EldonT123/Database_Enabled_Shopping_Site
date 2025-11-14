const express = require('express');
const router = express.Router();

router.get('/', function(req, res, next) {
    let productList = false;
    let html = '<div style="background: white; border-radius: 20px; padding: 40px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);">';

    if (req.session.productList) {
        productList = req.session.productList;
        html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px;">Your Shopping Cart</h1>';

        html += '<div style="overflow-x: auto;">';
        html += '<table style="width: 100%; border-collapse: collapse; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">';
        html += '<tr style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">';
        html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Product Id</th>';
        html += '<th style="padding: 15px; text-align: left; font-weight: 600;">Product Name</th>';
        html += '<th style="padding: 15px; text-align: center; font-weight: 600;">Quantity</th>';
        html += '<th style="padding: 15px; text-align: right; font-weight: 600;">Price</th>';
        html += '<th style="padding: 15px; text-align: right; font-weight: 600;">Subtotal</th>';
        html += '</tr>';

        let total = 0;
        for (let i = 0; i < productList.length; i++) {
            product = productList[i];
            if (!product) {
                continue;
            }

            let subtotal = Number(product.quantity) * Number(product.price);
            total += subtotal;

            let rowStyle = i % 2 === 0 ? 'background: #f7fafc;' : 'background: white;';
            html += '<tr style="' + rowStyle + ' transition: background 0.3s;" onmouseover="this.style.background=\'#edf2f7\'" onmouseout="this.style.background=\'' + (i % 2 === 0 ? '#f7fafc' : 'white') + '\'">';
            html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0;">' + product.id + '</td>';
            html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0;">' + product.name + '</td>';
            html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0; text-align: center;">' + product.quantity + '</td>';
            html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0; text-align: right;">$' + Number(product.price).toFixed(2) + '</td>';
            html += '<td style="padding: 15px; border-top: 1px solid #e2e8f0; text-align: right; font-weight: 600;">$' + subtotal.toFixed(2) + '</td>';
            html += '</tr>';
        }

        html += '<tr style="background: #2d3748; color: white;">';
        html += '<td colspan="4" style="padding: 15px; text-align: right; font-weight: 700; font-size: 1.1rem;">Order Total</td>';
        html += '<td style="padding: 15px; text-align: right; font-weight: 700; font-size: 1.1rem;">$' + total.toFixed(2) + '</td>';
        html += '</tr>';
        html += '</table>';
        html += '</div>';

        html += '<div style="display: flex; gap: 20px; margin-top: 30px; flex-wrap: wrap;">';
        html += '<a href="checkout" class="btn btn-primary" style="flex: 1; min-width: 200px; text-align: center;">Check Out</a>';
        html += '<a href="listprod" class="btn" style="flex: 1; min-width: 200px; background: #e2e8f0; color: #2d3748; text-align: center;">Continue Shopping</a>';
        html += '</div>';
    } else {
        html += '<h1 style="color: #2d3748; font-size: 2rem; margin-bottom: 30px; text-align: center;">Your shopping cart is empty!</h1>';
        html += '<div style="text-align: center; margin-top: 40px;">';
        html += '<a href="listprod" class="btn btn-primary" style="display: inline-block;">Start Shopping</a>';
        html += '</div>';
    }

    html += '</div>';

    res.render('showcart', {
        title: 'Your Shopping Cart',
        content: html
    });
});

module.exports = router;

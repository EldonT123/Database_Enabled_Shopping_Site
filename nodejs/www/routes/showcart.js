const express = require('express');
const router = express.Router();

router.get('/', function(req, res, next) {
    let productList = false;
    let html = '<div class="card">';

    if (req.session.productList) {
        productList = req.session.productList;
        html += '<h1 class="form-title">Your Shopping Cart</h1>';

        html += '<div class="table-container">';
        html += '<table class="styled-table">';
        html += '<thead><tr>';
        html += '<th>Product Id</th>';
        html += '<th>Product Name</th>';
        html += '<th class="text-center">Quantity</th>';
        html += '<th class="text-right">Price</th>';
        html += '<th class="text-right">Subtotal</th>';
        html += '</tr></thead>';
        html += '<tbody>';

        let total = 0;
        for (let i = 0; i < productList.length; i++) {
            product = productList[i];
            if (!product) {
                continue;
            }

            let subtotal = Number(product.quantity) * Number(product.price);
            total += subtotal;

            html += '<tr>';
            html += '<td>' + product.id + '</td>';
            html += '<td>' + product.name + '</td>';
            html += '<td class="text-center">' + product.quantity + '</td>';
            html += '<td class="text-right">$' + Number(product.price).toFixed(2) + '</td>';
            html += '<td class="text-right font-weight-bold">$' + subtotal.toFixed(2) + '</td>';
            html += '</tr>';
        }

        html += '</tbody>';
        html += '<tfoot><tr class="table-footer">';
        html += '<td colspan="4" class="text-right">Order Total</td>';
        html += '<td class="text-right">$' + total.toFixed(2) + '</td>';
        html += '</tr></tfoot>';
        html += '</table>';
        html += '</div>';

        html += '<div class="action-buttons">';
        html += '<a href="checkout" class="btn btn-primary">Check Out</a>';
        html += '<a href="listprod" class="btn btn-reset">Continue Shopping</a>';
        html += '</div>';
    } else {
        html += '<h1 class="form-title">Your shopping cart is empty!</h1>';
        html += '<div class="centered-actions">';
        html += '<a href="listprod" class="btn btn-primary">Start Shopping</a>';
        html += '</div>';
    }

    html += '</div>';

    res.render('showcart', {
        title: 'Your Shopping Cart',
        content: html
    });
});

module.exports = router;

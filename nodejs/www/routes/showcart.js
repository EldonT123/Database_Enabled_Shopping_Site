const express = require('express');
const router = express.Router();

router.get('/', function(req, res, next) {
    let productList = false;
    let html = '<div class="card">';

    if (req.session.productList && Object.keys(req.session.productList).length > 0) {
        productList = req.session.productList;
        html += '<h1 class="form-title">Your Shopping Cart</h1>';

        html += '<div class="table-container">';
        html += '<table class="styled-table" id="cartTable">';
        html += '<thead><tr>';
        html += '<th><input type="checkbox" id="selectAllCheckbox" onclick="toggleSelectAll()"></th>';
        html += '<th>Product Id</th>';
        html += '<th>Product Name</th>';
        html += '<th class="text-center">Quantity<span style="font-size: 0.8em; display: block;">Update</span></th>';
        html += '<th class="text-right">Price</th>';
        html += '<th class="text-right">Subtotal</th>';
        html += '</tr></thead>';
        html += '<tbody>';

        let total = 0;
        for (let i in productList) {
            product = productList[i];
            if (!product) {
                continue;
            }

            let subtotal = Number(product.quantity) * Number(product.price);
            total += subtotal;

            html += '<tr id="row-' + product.id + '" class="cart-row">';
            html += '<td><input type="checkbox" class="product-checkbox" value="' + product.id + '"></td>';
            html += '<td>' + product.id + '</td>';
            html += '<td>' + product.name + '</td>';
            html += '<td class="text-center">';
            html += '<input type="number" min="1" class="qty-input" value="' + product.quantity + '" data-product-id="' + product.id + '" onchange="updateQuantity(this)">';
            html += '</td>';
            html += '<td class="text-right">$' + Number(product.price).toFixed(2) + '</td>';
            html += '<td class="text-right font-weight-bold">$' + subtotal.toFixed(2) + '</td>';
            html += '</tr>';
        }

        html += '</tbody>';
        html += '<tfoot><tr class="table-footer">';
        html += '<td colspan="5" class="text-right">Order Total</td>';
        html += '<td class="text-right" id="orderTotal">$' + total.toFixed(2) + '</td>';
        html += '</tr></tfoot>';
        html += '</table>';
        html += '</div>';

        html += '<div class="action-buttons">';
        html += '<button class="btn btn-danger" onclick="deleteSelectedItems()" style="display:none;" id="deleteSelectedBtn">Delete Selected Items</button>';
        html += '<a href="checkout" class="btn btn-primary">Check Out</a>';
        html += '<a href="listprod" class="btn btn-reset">Continue Shopping</a>';
        html += '</div>';

        // JavaScript for dynamic deletion and quantity updates
        html += '<script>';
        html += 'function toggleSelectAll() {';
        html += '  let selectAll = document.getElementById("selectAllCheckbox").checked;';
        html += '  let checkboxes = document.querySelectorAll(".product-checkbox");';
        html += '  checkboxes.forEach(checkbox => {';
        html += '    checkbox.checked = selectAll;';
        html += '  });';
        html += '  updateDeleteButton();';
        html += '}';
        html += '';
        html += 'function updateDeleteButton() {';
        html += '  let selectedCount = document.querySelectorAll(".product-checkbox:checked").length;';
        html += '  let deleteBtn = document.getElementById("deleteSelectedBtn");';
        html += '  deleteBtn.style.display = selectedCount > 0 ? "inline-block" : "none";';
        html += '}';
        html += '';
        html += 'function updateQuantity(input) {';
        html += '  let productId = input.getAttribute("data-product-id");';
        html += '  let quantity = parseInt(input.value);';
        html += '  ';
        html += '  if (quantity < 1) {';
        html += '    alert("Quantity must be at least 1");';
        html += '    location.reload();';
        html += '    return;';
        html += '  }';
        html += '  ';
        html += '  fetch("/api/cart/updatequantity", {';
        html += '    method: "POST",';
        html += '    headers: {';
        html += '      "Content-Type": "application/json",';
        html += '    },';
        html += '    body: JSON.stringify({';
        html += '      productId: productId,';
        html += '      quantity: quantity';
        html += '    })';
        html += '  })';
        html += '  .then(response => response.json())';
        html += '  .then(data => {';
        html += '    if (data.success) {';
        html += '      document.getElementById("orderTotal").textContent = "$" + data.total;';
        html += '    } else {';
        html += '      alert(data.message);';
        html += '      location.reload();';
        html += '    }';
        html += '  })';
        html += '  .catch(error => {';
        html += '    console.error("Error:", error);';
        html += '    alert("Error updating quantity");';
        html += '  });';
        html += '}';
        html += '';
        html += 'function deleteSelectedItems() {';
        html += '  let selectedCheckboxes = document.querySelectorAll(".product-checkbox:checked");';
        html += '  if (selectedCheckboxes.length === 0) {';
        html += '    alert("Please select items to delete");';
        html += '    return;';
        html += '  }';
        html += '  if (confirm("Are you sure you want to remove " + selectedCheckboxes.length + " item(s) from your cart?")) {';
        html += '    let promises = [];';
        html += '    selectedCheckboxes.forEach(checkbox => {';
        html += '      let productId = checkbox.value;';
        html += '      promises.push(';
        html += '        fetch("/deletefromcart?id=" + productId)';
        html += '          .then(response => response.json())';
        html += '          .then(data => {';
        html += '            if (data.success) {';
        html += '              document.getElementById("row-" + productId).remove();';
        html += '              return data.itemCount;';
        html += '            }';
        html += '          })';
        html += '      );';
        html += '    });';
        html += '    Promise.all(promises).then(results => {';
        html += '      let lastItemCount = results[results.length - 1];';
        html += '      if (lastItemCount === 0) {';
        html += '        location.reload();';
        html += '      } else {';
        html += '        let total = 0;';
        html += '        document.querySelectorAll(".cart-row").forEach(row => {';
        html += '          let cells = row.querySelectorAll("td");';
        html += '          let qtyInput = cells[3].querySelector(".qty-input");';
        html += '          let quantity = Number(qtyInput.value);';
        html += '          let price = Number(cells[4].textContent.replace("$", ""));';
        html += '          total += quantity * price;';
        html += '        });';
        html += '        document.getElementById("orderTotal").textContent = "$" + total.toFixed(2);';
        html += '        document.getElementById("selectAllCheckbox").checked = false;';
        html += '        updateDeleteButton();';
        html += '      }';
        html += '    });';
        html += '  }';
        html += '}';
        html += '';
        html += 'document.querySelectorAll(".product-checkbox").forEach(checkbox => {';
        html += '  checkbox.addEventListener("change", updateDeleteButton);';
        html += '});';
        html += '</script>';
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
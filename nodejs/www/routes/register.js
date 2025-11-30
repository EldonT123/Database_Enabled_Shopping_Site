const express = require('express');
const router = express.Router();
const sql = require('mssql');

router.get('/', function(req, res, next) {
    let html = '<div class="card">';
    html += '<h1 class="form-title">Create Your Account</h1>';
    
    html += '<form method="POST" action="/register">';
    html += '<div class="form-group">';
    html += '<label for="firstName">First Name:</label>';
    html += '<input type="text" id="firstName" name="firstName" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="lastName">Last Name:</label>';
    html += '<input type="text" id="lastName" name="lastName" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="email">Email:</label>';
    html += '<input type="email" id="email" name="email" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="phonenum">Phone Number:</label>';
    html += '<input type="tel" id="phonenum" name="phonenum" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="address">Address:</label>';
    html += '<input type="text" id="address" name="address" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="city">City:</label>';
    html += '<input type="text" id="city" name="city" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="state">State/Province:</label>';
    html += '<input type="text" id="state" name="state" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="postalCode">Postal Code:</label>';
    html += '<input type="text" id="postalCode" name="postalCode" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="country">Country:</label>';
    html += '<input type="text" id="country" name="country" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="userid">Username:</label>';
    html += '<input type="text" id="userid" name="userid" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="password">Password:</label>';
    html += '<input type="password" id="password" name="password" required>';
    html += '</div>';
    
    html += '<div class="form-group">';
    html += '<label for="confirmPassword">Confirm Password:</label>';
    html += '<input type="password" id="confirmPassword" name="confirmPassword" required>';
    html += '</div>';
    
    html += '<button type="submit" class="btn btn-primary">Create Account</button>';
    html += '<a href="/" class="btn btn-reset">Cancel</a>';
    html += '</form>';
    
    html += '</div>';
    
    res.render('register', {
        title: 'Create Account',
        content: html
    });
});

router.post('/', function(req, res, next) {
    let firstName = req.body.firstName;
    let lastName = req.body.lastName;
    let email = req.body.email;
    let phonenum = req.body.phonenum;
    let address = req.body.address;
    let city = req.body.city;
    let state = req.body.state;
    let postalCode = req.body.postalCode;
    let country = req.body.country;
    let userid = req.body.userid;
    let password = req.body.password;
    let confirmPassword = req.body.confirmPassword;
    
    // Validation
    if (!firstName || !lastName || !email || !phonenum || !address || !city || !state || !postalCode || !country || !userid || !password) {
        return renderError(res, 'All fields are required.');
    }
    
    if (password !== confirmPassword) {
        return renderError(res, 'Passwords do not match.');
    }
    
    if (password.length < 6) {
        return renderError(res, 'Password must be at least 6 characters long.');
    }
    
    // Email format validation
    let emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return renderError(res, 'Please enter a valid email address.');
    }
    
    (async function() {
        try {
            let pool = await sql.connect(dbConfig);
            
            // Check if email already exists
            let emailCheck = await pool.request()
                .input('email', sql.VarChar, email)
                .query('SELECT email FROM customer WHERE email = @email');
            
            if (emailCheck.recordset.length > 0) {
                return renderError(res, 'Email already exists. Please use a different email.');
            }
            
            // Check if userid already exists
            let userCheck = await pool.request()
                .input('userid', sql.VarChar, userid)
                .query('SELECT userid FROM customer WHERE userid = @userid');
            
            if (userCheck.recordset.length > 0) {
                return renderError(res, 'Username already exists. Please choose a different username.');
            }
            
            // Insert new customer
            let result = await pool.request()
                .input('firstName', sql.VarChar, firstName)
                .input('lastName', sql.VarChar, lastName)
                .input('email', sql.VarChar, email)
                .input('phonenum', sql.VarChar, phonenum)
                .input('address', sql.VarChar, address)
                .input('city', sql.VarChar, city)
                .input('state', sql.VarChar, state)
                .input('postalCode', sql.VarChar, postalCode)
                .input('country', sql.VarChar, country)
                .input('userid', sql.VarChar, userid)
                .input('password', sql.VarChar, password)
                .query(`INSERT INTO customer (firstName, lastName, email, phonenum, address, city, state, postalCode, country, userid, password)
                        VALUES (@firstName, @lastName, @email, @phonenum, @address, @city, @state, @postalCode, @country, @userid, @password)`);
            
            let html = '<div class="card">';
            html += '<h1 class="form-title">Account Created Successfully!</h1>';
            html += '<p>Your account has been created. You can now log in.</p>';
            html += '<a href="/login" class="btn btn-primary">Go to Login</a>';
            html += '</div>';
            
            res.render('register', {
                title: 'Account Created',
                content: html
            });
        } catch(err) {
            console.error('Registration error:', err);
            renderError(res, 'An error occurred during registration. Please try again.');
        }
    })();
});

function renderError(res, message) {
    let html = '<div class="card">';
    html += '<h1 class="form-title">Registration Error</h1>';
    html += '<div class="alert alert-error">';
    html += '<p>' + message + '</p>';
    html += '</div>';
    html += '<a href="/register" class="btn btn-primary">Try Again</a>';
    html += '</div>';
    
    res.render('register', {
        title: 'Registration Error',
        content: html
    });
}

module.exports = router;
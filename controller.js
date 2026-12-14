import db from './db.js';
import crypto from 'node:crypto'; // used for hashes

// database connection example
export async function getDatabaseTest(req, res, next) {
	try {
		const [rows] = await db.execute(
			'SELECT * FROM university.users WHERE id = ?',
			[4]
		);

		res.send(`Username: ${rows[0].username}`);
	} catch (error) {
		next(error);
	}
}

// get products
export async function getProducts(req, res, next) {

	// selected category on main shopping page dropdown
	// if req.body?.category is undefined, category is all (category should be all when page visited for first time)
	const category = req.body?.category ?? 'All';

	const [error] = req.flash('error');
	const [success] = req.flash('success');
	const message = error || success || '';
	const messageType = error ? 'error' : success ? 'ok' : '';

	try {
		if (category === 'All') {
			const [products] = await db.execute(
				'SELECT * FROM Product where discontinued = false'
			);
			res.render('main', { title: 'Retro Game Store', 
								 products, 
								 user: req.session.user, 
								 category, 
								 message, 
								 messageType
							    });
		} else {
			const [products] = await db.execute(
				'SELECT * FROM Product where category = ? AND discontinued = false', [category]
			);
			res.render('main', { title: 'Retro Game Store', 
								 products, 
								 user: req.session.user, 
								 category, 
								 message, 
								 messageType
							    });
		}

	} catch (error) {
		next(error);
	}
}

// get products
export async function getProduct(req, res, next) {

	// selected category on main shopping page dropdown
	const product_id = req.params.id;

	try {
			const [products] = await db.execute(
				'SELECT * FROM Product WHERE id = ?',
				[product_id]
			);

			const product = products[0];

			res.render('product', { title: product_id[0].name, 
								 product, 
								 user: req.session.user
							    });

	} catch (error) {
		next(error);
	}
}

export async function employeeGetProducts(req, res, next) {
	const [error] = req.flash('error');
	const [success] = req.flash('success');
	const message = error || success || '';
	const messageType = error ? 'error' : success ? 'ok' : '';

	try {
		const [products] = await db.execute(
			'SELECT * FROM Product'
		);

		const selectedProductId = req.body?.selectedId ?? products[0].id;

		const [stockHistory] = await db.execute(
			'SELECT *, c.username AS customer_username, e.username AS employee_username FROM ProductHistory AS ph LEFT JOIN Employee AS e ON ph.employee_id = e.id LEFT JOIN Customer AS c ON ph.customer_id = c.id WHERE product_id = ? AND (old_stock IS NOT NULL OR new_stock IS NOT NULL)',
			[selectedProductId]
		);
		const [priceHistory] = await db.execute(
			'SELECT * FROM ProductHistory AS ph LEFT JOIN Employee AS e ON ph.employee_id = e.id WHERE product_id = ? AND (old_price IS NOT NULL OR new_price IS NOT NULL)',
			[selectedProductId]
		);

		res.render('employee-main', { title: 'Retro Game Store', 
							 products, 
							 selectedProductId,
							 stockHistory,
							 priceHistory,
							 user: req.session.user,
							 message, 
							 messageType
						    });
	} catch (error) {
		next(error);
	}
}

export async function employeeChangePrice(req, res, next) {
	const selectedProductId = req.body.selectedProduct;
	const newPrice = req.body.newPrice;
	const employeeId = await db.execute(
		"SELECT id FROM Employee WHERE username = ?",
		[req.session.user.username]
	);
	const oldPrice = await db.execute(
		"SELECT price FROM Product WHERE id = ?",
		[selectedProductId]
	);
	await db.execute(
		"UPDATE Product SET price = ? WHERE id = ?",
		[newPrice, selectedProductId]
	);
	await db.execute(
		"CALL log_product_update(?, ?, ?, ?, ?, ?, ?, ?, ?)",
		['update', selectedProductId, null, null, employeeId[0][0].id, null, null, oldPrice[0][0].price, newPrice]
	);
	req.flash('success', 'Price updated!');
	return res.redirect('/employee-main');
}

export async function employeeChangeStock(req, res, next) {
	const selectedProductId = req.body.selectedProduct;
	const newStock = req.body.newStock;
	const employeeId = await db.execute(
		"SELECT id FROM Employee WHERE username = ?",
		[req.session.user.username]
	);
	const oldStock = await db.execute(
		"SELECT stock FROM Product WHERE id = ?",
		[selectedProductId]
	);
	await db.execute(
		"UPDATE Product SET stock = ? WHERE id = ?",
		[newStock, selectedProductId]
	);
	await db.execute(
		"CALL log_product_update(?, ?, ?, ?, ?, ?, ?, ?, ?)",
		['update', selectedProductId, null, null, employeeId[0][0].id, oldStock[0][0].stock, newStock, null, null]
	);
	req.flash('success', 'Stock updated!');
	return res.redirect('/employee-main');
}

export async function getCart(req, res, next) {

	const username = req.session.user?.username;

	if (!username) {
		req.flash('error', 'Your session expired. Please log in again.');
		return res.redirect('/login');
	}

	const [error] = req.flash('error');
	const [success] = req.flash('success');
	const message = error || success || '';
	const messageType = error ? 'error' : success ? 'ok' : '';

	const [customer_rows] = await db.execute(
		'SELECT id FROM Customer WHERE username = ?',
		[username]
	);
	const customer_id = customer_rows[0].id;

	try {

		const [cartItems] = await db.execute(
			'SELECT * FROM ShoppingCart AS sc JOIN Product as p ON p.id = sc.product_id WHERE sc.customer_id = ?',
			[customer_id]
		);

		const [totalRows] = await db.execute(
		`SELECT COALESCE(SUM(sc.quantity * p.price), 0) AS total
		FROM ShoppingCart AS sc
		JOIN Product AS p ON p.id = sc.product_id
		WHERE sc.customer_id = ?`,
		[customer_id]
		);

		const cartTotal = Number(totalRows[0].total);

		res.render('cart', { title: 'Your cart', 
								cartItems,
								cartTotal, 
								user: req.session.user, 
								message, 
								messageType
							});

	} catch (error) {
		next(error);
	}
}

// add product to user's cart
export async function addToCart(req, res, next) {
	const username = req.session.user?.username;
	const product_id = Number(req.body.productId);
	const quantity = Number(req.body.quantity);
	const product_name = req.body.productName;

	if (!username) {
		req.flash('error', 'Your session expired. Please log in again.');
		return res.redirect('/login');
	}

	try {
		const [customer_rows] = await db.execute(
			'SELECT id FROM Customer WHERE username = ?',
			[username]
		);
		if (customer_rows.length === 0) {
			req.flash('error', 'Make sure you are logged in before adding products to cart.');
			return res.redirect('/');
		}
		const customer_id = customer_rows[0].id;

		const [product_rows] = await db.execute(
			'SELECT stock FROM Product WHERE id = ? AND discontinued = false',
			[product_id]
		);
		const product_stock = product_rows[0].stock;

		const [cart_rows] = await db.execute(
			'SELECT quantity FROM ShoppingCart WHERE customer_id = ? AND product_id = ?',
			[customer_id, product_id]
		);
		const cart_quantity = cart_rows[0]?.quantity;

		const alreadyInCart = cart_quantity ?? 0;
		if (alreadyInCart + quantity > product_stock) {
			req.flash('error', 'You already have some of this item in your cart. The maximum amount you can add to your cart without exceeding our stock is ' + (product_stock - alreadyInCart) +'.');
			return res.redirect('/');
		}

		await db.execute(
			'INSERT INTO ShoppingCart VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE quantity = quantity + ?',
			[customer_id, product_id, quantity, quantity]
		)

		req.flash('success', quantity + ' × ' + product_name + ' added to cart.');
		return res.redirect('/');

	} catch (error) {
		next(error);
	}
}

export async function modifyCart(req, res, next) {
	const product_id = Number(req.body.productId);
	const product_name = req.body.productName;
	const username = req.session.user?.username;
	const newquantity = req.body.quantity;

	if (!username) {
		req.flash('error', 'Your session expired. Please log in again.');
		return res.redirect('/login');
	}

	try {
	const [customer_rows] = await db.execute(
		'SELECT id FROM Customer WHERE username = ?',
		[username]
	);
	if (customer_rows.length === 0) {
		req.flash('error', 'Make sure you are logged in before adding products to cart.');
		return res.redirect('/');
	}
	const customer_id = customer_rows[0].id;

	await db.execute(
		'UPDATE ShoppingCart SET quantity = ? WHERE customer_id = ? AND product_id = ?',
		[newquantity, customer_id, product_id]
	);

	req.flash('success', 'Quantity of ' + product_name + ' changed to ' + newquantity + '.');
	return res.redirect('/cart');

	} catch (error) {
		next(error);
	}
}

export async function deleteFromCart(req, res, next) {
	const product_id = Number(req.body.productId);
	const product_name = req.body.productName;
	const username = req.session.user?.username;

	if (!username) {
		req.flash('error', 'Your session expired. Please log in again.');
		return res.redirect('/login');
	}

	try {
		const [customer_rows] = await db.execute(
			'SELECT id FROM Customer WHERE username = ?',
			[username]
		);
		if (customer_rows.length === 0) {
			req.flash('error', 'Make sure you are logged in before adding products to cart.');
			return res.redirect('/');
		}
		const customer_id = customer_rows[0].id;

		await db.execute(
			'DELETE FROM ShoppingCart WHERE customer_id = ? AND product_id = ?',
			[customer_id, product_id]
		);

		req.flash('success', product_name + ' removed from cart.');
		return res.redirect('/cart');

	} catch (error) {
		next(error);
	}
}

export async function checkoutCart(req, res, next) {
	const username = req.session.user?.username;

	if (!username) {
		req.flash('error', 'Your session expired. Please log in again.');
		return res.redirect('/login');
	}

	const connection = await db.getConnection();

	try {
		const [customer_rows] = await db.execute(
			'SELECT id FROM Customer WHERE username = ?',
			[username]
		);
		const customer_id = customer_rows[0].id;

		await connection.execute(
			'CALL checkout(?, @p_order_id, @p_out_of_stock_product)',
			[customer_id]
		);

		const [rows] = await connection.execute(
			'SELECT @p_order_id AS orderID, @p_out_of_stock_product AS outOfStockID'
		);

		const {orderID, outOfStockID} = rows[0];

		if (orderID) {
			req.flash('success', 'Thank you! Your order number is ' + orderID);
			return res.redirect('/orders');
		} else if (outOfStockID) {
			const [stock_rows] = await db.execute(
				'SELECT stock, name FROM Product WHERE id = ?',
				[outOfStockID]
			);
			req.flash('error', 'Not enough stock for ' + stock_rows[0].name + ': only ' + stock_rows[0].stock + ' left. Please update or remove item. Nothing was changed, and no order was created.');
			return res.redirect('/cart');
		}
	} catch (error) {
		next(error);
	} finally {
		connection.release();
	}
}

export async function getOrders(req, res, next) {
	const username = req.session.user?.username;

	if (!username) {
		req.flash('error', 'Your session expired. Please log in again.');
		return res.redirect('/login');
	}

	const [error] = req.flash('error');
	const [success] = req.flash('success');
	const message = error || success || '';
	const messageType = error ? 'error' : success ? 'ok' : '';
	try {
		const [customer_rows] = await db.execute(
			'SELECT id FROM Customer WHERE username = ?',
			[username]
		);
		if (customer_rows.length === 0) {
			req.flash('error', 'Make sure you are logged in before viewing orders');
			return res.redirect('/');
		}
		const customer_id = customer_rows[0].id;

		const [orders] = await db.execute(
			'SELECT * FROM Orders where customer_id = ? ORDER BY time DESC',
			[customer_id]
		);

		const [orderItems] = await db.execute(
			'SELECT oi.*, p.name FROM OrderItems AS oi JOIN Orders AS o ON o.id = oi.order_id JOIN Product AS p ON p.id = oi.product_id WHERE customer_id = ? ORDER BY oi.order_id, p.name',
			[customer_id]
		);
		
		// map orders to their respective items
		// this code block was generated using GitHub Copilot
		const ordersWithItems = orders.map(order => ({
		...order,
		items: orderItems.filter(item => item.order_id === order.id)
		}));

		res.render('orders', { 
								title: 'Orders', 
								orders: ordersWithItems, 
								user: req.session.user, 
								message, 
								messageType
							});

	} catch (error) {
		next(error);
	}
}

// register user and add their data to Customer table
export async function registerCustomer(req, res) {
	const {username, password, passwordconfirm, firstname, lastname, email, address} = req.body;

	const [usernames] = await db.execute(
		'SELECT * FROM Customer WHERE username = ?', [username]
	);
	if (usernames.length > 0) {
		req.flash('error', 'That username is already taken.');
		req.flash('registerForm', {username, firstname, lastname, email, address});
		res.redirect('/registration');
		return;
	}
	if (password.length < 8) {
		req.flash('error', 'Your password must be at least 8 characters long.');
		req.flash('registerForm', {username, firstname, lastname, email, address});
		res.redirect('/registration');
		return;
	}
	if (password != passwordconfirm) {
		req.flash('error', 'The passwords do not match.');
		req.flash('registerForm', {username, firstname, lastname, email, address});
		res.redirect('/registration');
		return;
	}
	await db.execute(
		'INSERT INTO Customer(username, password, first_name, last_name, email, address) VALUES (?, sha2(?, 256), ?, ?, ?, ?)',
		[username, password, firstname, lastname, email, address]
	);
	const id = await db.execute(
		'SELECT id FROM Customer WHERE username = ?', [username]
	);

	req.session.user = {
		username,
		firstName: firstname,
		lastName: lastname
	};
	req.flash('success', 'Registration successful!');
	res.redirect('/');
	return;
}

export async function changePassword(req, res) {
	const {password, newpassword, newpasswordconfirm} = req.body;
	const userpassword = await db.execute(
		'SELECT password FROM Customer WHERE username = ?', [req.session.user?.username]
	);
	var inputtedpassword = crypto.createHash('sha256').update(password).digest('hex');
	if (inputtedpassword != userpassword[0][0].password) {
		req.flash('error', 'Incorrect current password.');
		res.redirect('/change-password');
		return;
	}
	if (newpassword.length < 8) {
		req.flash('error', 'Your new password must be at least 8 characters long.');
		res.redirect('/change-password');
		return;
	}
	if (newpassword != newpasswordconfirm) {
		req.flash('error', 'The new passwords do not match.');
		res.redirect('/change-password');
		return;
	}
	await db.execute(
		'UPDATE Customer SET password = sha2(?, 256) WHERE username = ?',
		[newpassword, req.session.user?.username]
	);

	req.flash('success', 'Password change successful!');
	res.redirect('/');
	return;
}

// Changes temp employee password and changes database to say thay do not need to change it again.
export async function setEmployeePassword(req, res) {
	const {newpassword, newpasswordconfirm} = req.body;
	if (newpassword.length < 8) {
		req.flash('error', 'Your new password must be at least 8 characters long.');
		res.redirect('/employee-new-password');
		return;
	}
	if (newpassword != newpasswordconfirm) {
		req.flash('error', 'The new passwords do not match.');
		res.redirect('/employee-new-password');
		return;
	}
	await db.execute(
		'UPDATE Employee SET password = sha2(?, 256) WHERE username = ?',
		[newpassword, req.session.user?.username]
	);
	await db.execute(
		"UPDATE Employee SET must_reset = false WHERE username = ?",
		[req.session.user?.username]
	);

	req.flash('success', 'Password change successful!');
	res.redirect('/employee-main');
	return;
}

// example login and session use
export async function postLogin(req, res) {
	const { username, password } = req.body;

	// get hashed password from database
	const pass = await db.execute(
		'SELECT password, first_name, last_name, id FROM Customer WHERE username = ?',
		[username]
	);
	// check that inputted username exists
	if (pass[0].length === 0) {
		req.flash('error', 'Invalid username or password');
		res.redirect('/login');
		return;
	}

	// hash inputted password
	var hash = crypto.createHash('sha256').update(password).digest('hex');
	
	// compare created hash to hash in database
	if (hash == pass[0][0].password) {
		req.session.user = {
			username,
			// define first and last name within req.session.user for use in welcome message
			firstName: pass[0][0].first_name,
			lastName: pass[0][0].last_name
		};
		// redirect to main page on successful login
		res.redirect('/');
		return;
	}
	// redirect to login on wrong password
	req.flash('error', 'Invalid username or password.');
	res.redirect('/login');
	return;
}

// logout
export function postLogout(req, res, next) {
	// destory session
	req.session.destroy((error) => {
		if (error) {
			next(error);
			return;
		}
		// generate new session so that message can show
		req.sessionStore.generate(req);
		req.flash('success', 'Successfully logged out!');
		res.redirect('/login');
		return;
	});
	
}

export async function postEmployeeLogin(req, res) {
	const { username, password } = req.body;

	// get hashed password from database
	const pass = await db.execute(
		'SELECT password FROM Employee WHERE username = ?',
		[username]
	);

	// check that inputted username exists
	if (pass[0].length === 0) {
		req.flash('error', 'Invalid username or password');
		res.redirect('/employee-login');
		return;
	}

	// hash inputted password
	var hash = crypto.createHash('sha256').update(password).digest('hex');
	
	// compare created hash to hash in database
	if (hash == pass[0][0].password) {
		req.session.user = { 
			username
		};

		// Get if the employee needs to change their password
		const needsChange = await db.execute(
			'SELECT must_reset FROM Employee WHERE username = ?',
			[username]
		);
		if (needsChange[0][0]['must_reset']) {
			res.redirect('/employee-new-password');
		} else {
			res.redirect('/employee-main');
		}

		return;
	}
	
	req.flash('error', 'Invalid username or password');
	res.redirect('/employee-login');
	return;
}

// parameter route example
export function getParameter(req, res) {
	const parameter = req.params.id;

	console.log(`Your parameter id is: ${parameter}`);
	res.json({ message: 'Hello there!', parameter });
}

import db from './db.js';
import crypto from 'node:crypto'; // used for hashes

// database connection example
export async function getDatabaseTest(req, res, next) {
	try {
		const [rows] = await db.execute(
			'SELECT * FROM university.users WHERE id = ?',
			[4]
		);

		console.log(rows);
		res.send(`Username: ${rows[0].username}`);
	} catch (error) {
		next(error);
	}
}

// get products
export async function getProducts(req, res, next) {

	// selected category on main shopping page dropdown
	const category = req.body?.category ?? 'All';

	console.log(category);

	try {
		if (category === 'All') {
			const [products] = await db.execute(
				'SELECT * FROM Product'
			);
			res.render('main', { title: 'Retro Game Store', products, user: req.session.user, category });
		} else {
			const [products] = await db.execute(
				'SELECT * FROM Product where category = ?', [category]
			);
			res.render('main', { title: 'Retro Game Store', products, user: req.session.user, category});
		}

	} catch (error) {
		next(error);
	}
}

// example login and session use
export async function postLogin(req, res) {
	const { username, password } = req.body;

	// get hashed password from database
	const pass = await db.execute(
		'SELECT password FROM Customer WHERE username = ?',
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
		req.session.user = { username };
		res.redirect('/');
		return;
	}
	
	req.flash('error', 'Invalid username or password');
	res.redirect('/login');
	return;
}

// logout example
export function postLogout(req, res, next) {
	req.session.destroy((error) => {
		if (error) {
			next(error);
			return;
		}
		res.clearCookie('connect.sid');
		req.flash('success', 'Successfully logged out!');
		res.redirect('/login');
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
		req.session.user = { username };

		// Get if the employee needs to change their password
		const needsChange = await db.execute(
			'SELECT must_reset FROM Employee WHERE username = ?',
			[username]
		);
		console.log(needsChange);
		if (needsChange[0][0]['must_reset']) {
			// TODO: Redirect to emp pass change
			console.log("Must change password!");
		} else {
			res.redirect('/');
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

drop table if exists ProductHistory;
drop table if exists OrderItems;
drop table if exists ShoppingCart;
drop table if exists Orders;
drop table if exists Customer;
drop table if exists Product;
drop table if exists Category;
drop table if exists Employee;

drop table if exists Employee;
create table Employee (
	id int primary key not null AUTO_INCREMENT,
	username varchar(30) unique not null,
	email varchar(50) unique,
	password char(64) not null,
	must_reset bool
);

drop table if exists Category;
create table Category (
	name char(20) primary key,
	description char(255)
);

drop table if exists Product;
create table Product (
	id int primary key not null AUTO_INCREMENT,
	name char(30) not null,
	description char(255),
	price decimal(10,2),
	stock_threshold int,
	stock int,
	img nvarchar(260),
	discontinued bool,
	category char(20),
	foreign key (category) references Category(name)
);

drop table if exists Customer;
create table Customer (
	id int primary key AUTO_INCREMENT,
	username varchar(30) unique not null,
	password char(64) not null,
	first_name varchar(20),
	last_name varchar(20),
	email varchar(50) unique,
	address varchar(120)
);

drop table if exists Orders;
create table Orders (
	id int primary key AUTO_INCREMENT,
	total decimal(10,2),
	time timestamp,
	status enum('Delivered', 'Cancelled', 'Shipped', 'Processing'),
	customer_id int,
	foreign key (customer_id) references Customer(id)
);

drop table if exists ProductHistory;
create table ProductHistory (
	id int primary key AUTO_INCREMENT,
	action enum('insert', 'update', 'delete'),
	time timestamp,
	product_id int,
	order_id int,
	customer_id int,
	employee_id int,
	old_stock int,
	new_stock int,
	old_price decimal(10,2),
	new_price decimal(10,2),
	foreign key (product_id) references Product(id),
	foreign key (customer_id) references Customer(id),
	foreign key (employee_id) references Employee(id),
	foreign key (order_id) references Orders(id)
);

create table OrderItems (
	order_id int not null,
	product_id int not null,
	quantity int not null,
	price decimal(10,2) not null,
	
	primary key (order_id, product_id),
	
	foreign key (order_id) references Orders(id),
	foreign key (product_id) references Product(id),
	
	check (quantity > 0) 
);

create table ShoppingCart (
	customer_id int not null,
	product_id int not null,
	quantity int not null,
	
	primary key (customer_id, product_id),
	
	foreign key (customer_id) references Customer(id),
	foreign key (product_id) references Product(id),
	
	check (quantity > 0) 
);

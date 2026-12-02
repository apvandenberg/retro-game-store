delimiter //

drop procedure if exists create_employee //
create procedure create_employee(
	in username varchar(30),
	in email varchar(50)
)
begin
	declare emp_count int;
	start transaction;
	select count(*) into emp_count from Employee;
	insert into Employee (id, username, email, password, must_reset)
				  values (emp_count, username, email, sha256("tempRetro2026!"), true);
	commit;
end //

drop procedure if exists insert_category //
create procedure insert_category(
	in name char(20),
	in description char(255)
)
begin
	start transaction;
	insert into Category (name, description)
				  values (name, description);
	commit;
end //

DROP PROCEDURE IF EXISTS insert_product //
CREATE PROCEDURE insert_product(
    IN product_name char(30),
    IN product_description char(255),
    IN product_price decimal(10, 2),
    IN product_stock_threshold int,
    IN product_initial_stock int,
    IN product_img nvarchar(260),
    IN product_category char(20),
    IN employee_id int
)
BEGIN
    declare product_id int;
	declare history_id int;
	start transaction;
    if not exists (select name from Category where name = product_category) then
    	select "Category doesn't exist";
		rollback;
	else

    	select count(*) into product_id from Product;
		select count(*) into history_id from ProductHistory;
    	insert into Product values
    		(product_id, product_name, product_description, product_price, product_stock_threshold, product_initial_stock, product_img, product_category)
    	;
		insert into ProductHistory values
			(history_id, 'insert', current_timestamp, product_id, null, null, employee_id, null, product_initial_stock, null, product_price)
		;
		select "Product inserted successfully";
		commit;
	end if;
END //

drop procedure if exists log_product_update //
create procedure log_product_update(
	in action enum('insert', 'update', 'delete'),
	in product_id int,
	in order_id int,
	in customer_id int,
	in employee_id int,
	in old_stock decimal(10,2),
	in new_stock decimal(10,2),
	in old_price decimal(10,2),
	in new_price decimal(10,2)
)
begin
	declare log_count int;
	declare timing timestamp;
	start transaction;
	select count(*) into log_count from ProductHistory;
	insert into ProductHistory (id, action, time, product_id, order_id, customer_id, employee_id, old_stock, new_stock, old_price, new_price)
						values (log_count, action, CURRENT_TIMESTAMP(), product_id, order_id, customer_id, employee_id, old_stock, new_stock, old_price, new_price);
	commit;
end //





drop trigger if exists product_id_change //
create trigger product_id_change
before update on Product
for each row
begin
	if old.id <> new.id then
		signal sqlstate '45000'
		set message_text = 'The prod id is not allowed to be changed';
	end if;
end //

drop trigger if exists product_deletion //
create trigger product_deletion
before delete on Product
for each row
begin
	if not (@reset_sample_data <=> 1) then
		signal sqlstate '45000'
		set message_text = 'Thr prod';
	end if;
end //




drop procedure if exists checkout //
create procedure checkout (
    in p_customer_id int,
    out p_order_id int,
    out p_out_of_stock_product int
)
begin
    declare v_done int default 0;
    declare v_product_id int;
    declare v_quantity int;
    declare v_price decimal(10,2);
    declare v_stock int;
    declare v_discontinued bool;
    declare v_total decimal(10,2) default 0;
    declare cart_cursor cursor for
        select product_id, quantity
        from ShoppingCart
        where customer_id = p_customer_id;
    declare continue handler for not found
        set v_done = 1;
    declare exit handler for sqlexception
    begin
        rollback;
        set p_order_id = null;
        resignal;
    end;
    set p_order_id = null;
    set p_out_of_stock_product = null;
    start transaction;
    insert into Orders (customer_id, time, total)
    values (p_customer_id, now(), 0);
    set p_order_id = last_insert_id();
    open cart_cursor;
    cart_loop: loop
        fetch cart_cursor into v_product_id, v_quantity;
        if v_done = 1 then
            leave cart_loop;
        end if;
        select price, stock, discontinued
        into v_price, v_stock, v_discontinued
        from Product
        where id = v_product_id
        for update;
        if v_stock < v_quantity or v_discontinued = true then
            set p_out_of_stock_product = v_product_id;
            close cart_cursor;
            rollback;
            set p_order_id = null;
            return;
        else
            insert into OrderItems (order_id, product_id, quantity, price)
            values (p_order_id, v_product_id, v_quantity, v_price);
            update Product
            set stock = stock - v_quantity
            where id = v_product_id;
            call log_product_update(
                p_customer_id,
                p_order_id
            );
            set v_total = v_total + (v_price * v_quantity);
        end if;
    end loop;
    close cart_cursor;
    update Orders
    set total = v_total
    where id = p_order_id;
    delete from ShoppingCart
    where customer_id = p_customer_id;
    commit;
end //






delimiter ;

























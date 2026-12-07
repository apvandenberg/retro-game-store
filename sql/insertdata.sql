-- Employees
insert into Employee (id, username, email, password, must_reset)
			  values (0, "apvanden", "apvanden@retro.com", sha2("NESEntertainment1985", 256), false);
call create_employee("dmjezows", "dmjezows@retro.com");
select * from Employee e ;
-- drop table Employee;
-- Customers
insert into Customer (username, password, first_name, last_name, email, address)
			  values ("dpteddy", sha2("TeddyRetro2026!", 256), "Dominic", "Teddy", "dpteddy@gmail.com", "123 Main St. Houghton, MI"),
					 ("madupla", sha2("RetroGames2026!", 256), "Mark", "Duplass", "madupla@gmail.com", "456 Oak St. Hancock, MI"),
					 ("mmfisch", sha2("warfStache2012!", 256), "Mark", "Fischbach", "mmfisch@gmail.com", "789 Pine St. Calumet, MI");
select * from Customer;
-- Categories
call insert_category("Games", "Physical copies of retro video games");
call insert_category("Accessories", "Peripherals for consoles such as controllers or cases");
call insert_category("Consoles", "Working retro video game consoles");
call insert_category("Extras", "Other retro collectibles like shirts figurines or posters");
select * from Product;
-- Products name, description, price, stock threshold, initial stock, img, category, employee id
call insert_product("Silent Hill 2", "Horror game for the PS2", 39.99, 3, 6, "silent_hill_2.jpg", "Games", 1);
call insert_product("Super Metroid", "Adventure game for the SNES", 19.99, 5, 20, "super_metroid.jpg", "Games", 1);
call insert_product("SNES", "Nintendo console released in 1991", 149.99, 5, 4, "snes.jpg", "Consoles", 1);
call insert_product("Playstation 2", "Sony console released in 2000", 199.99, 6, 10, "ps2.jpg", "Consoles", 1);
call insert_product("Nintendo 64", "Nintendo console released in 1996", 99.99, 5, 2, "n64.jpg", "Consoles", 1);
call insert_product("DOOM T-shirt", "T-shirt with the DOOM video game logo", 9.99, 3, 10, "doom_shirt.jpg", "Extras", 1);
call insert_product("Leon Kennedy RE4 Funko POP", "Figurine of Leon Kennedy from Resident Evil 4", 29.99, 4, 5, "leon_kennedy_re4_funko.jpg", "Extras", 1);
call insert_product("NES Blaster", "Light blaster addon for the NES", 42.99, 3, 7, "nes_blaster.jpg", "Assessories", 1);
call insert_product("Game Boy Carrying Case", "Protective carrying case for the Game Boy", 15.99, 4, 8, "game_boy_case.jpg", "Accessories", 1);
call insert_product("Virtual Boy Controller", "Controller for the Virtual Boy Console", 65.99, 2, 3, "vb_controller.jpg", "Accessories", 1);
update Product set discontinued = true where name = "Virtual Boy Controller";
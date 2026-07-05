-- phpMyAdmin SQL Dump
-- version 5.2.0
-- https://www.phpmyadmin.net/
--
-- Host: localhost:8889
-- Generation Time: May 08, 2023 at 11:29 PM
-- Server version: 5.7.39
-- PHP Version: 7.4.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `test`
--

-- --------------------------------------------------------

--
-- Table structure for table `appointments`
--

CREATE TABLE `appointments` (
  `id` int(11) NOT NULL,
  `code` varchar(255) NOT NULL,
  `source` varchar(255) NOT NULL,
  `destination` varchar(255) NOT NULL,
  `start_datetime` datetime NOT NULL,
  `end_datetime` datetime NOT NULL,
  `bus` varchar(255) NOT NULL,
  `price` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- Dumping data for table `appointments`
--

INSERT INTO `appointments` (`id`, `code`, `source`, `destination`, `start_datetime`, `end_datetime`, `bus`, `price`) VALUES
(51, 'test1', 'CAI', 'ALEX', '2023-05-15 04:00:00', '2023-05-15 06:00:00', 'bus1', 100),
(56, 'test4', 'ASW', 'SIN', '2023-05-13 22:30:30', '2023-05-14 07:30:30', 'bus2', 300),
(57, 'test2', 'HEL', 'ALEX', '2023-05-15 00:40:30', '2023-05-15 03:40:30', 'bus1', 80),
(58, 'test3', 'ALEX', 'SIN', '2023-05-17 16:40:00', '2023-05-17 22:40:10', 'bus5', 500);

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `id` int(11) NOT NULL,
  `user_email` varchar(255) NOT NULL,
  `appointment_code` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`id`, `user_email`, `appointment_code`) VALUES
(1, 'User@gmail.com', 'test1'),
(2, 'User@gmail.com', 'test4'),
(3, 'User@gmail.com', 'test4'),
(4, 'User@gmail.com', 'test4'),
(5, 'User@gmail.com', 'test4'),
(6, 'User@gmail.com', 'test4'),
(7, 'User@gmail.com', 'test4'),
(8, 'User@gmail.com', 'test4'),
(9, 'User@gmail.com', 'test4'),
(10, 'User@gmail.com', 'test4'),
(11, 'User@gmail.com', 'test4'),
(12, 'User@gmail.com', 'test4'),
(13, 'User@gmail.com', 'test4');

-- --------------------------------------------------------

--
-- Table structure for table `busses`
--

CREATE TABLE `busses` (
  `id` int(11) NOT NULL,
  `code` varchar(255) NOT NULL,
  `capacity` int(11) NOT NULL,
  `model` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- Dumping data for table `busses`
--

INSERT INTO `busses` (`id`, `code`, `capacity`, `model`) VALUES
(6, 'bus1', 100, 'bmw'),
(7, 'bus3', 100, 'gmc'),
(8, 'bus4', 15, 'kia'),
(11, 'bus2', 12, 'honda'),
(12, 'bus5', 15, 'mitsubishi');

-- --------------------------------------------------------

--
-- Table structure for table `destinations`
--

CREATE TABLE `destinations` (
  `id` int(11) NOT NULL,
  `code` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- Dumping data for table `destinations`
--

INSERT INTO `destinations` (`id`, `code`, `name`) VALUES
(8, 'ALEX', 'Alexandria'),
(9, 'ASW', 'Aswan'),
(7, 'CAI', 'Cairo'),
(10, 'HEL', 'Helwan'),
(13, 'SIN', 'Sinai');

-- --------------------------------------------------------

--
-- Table structure for table `requests`
--

CREATE TABLE `requests` (
  `id` int(11) NOT NULL,
  `code` varchar(255) NOT NULL,
  `user_email` varchar(255) NOT NULL,
  `appointment_code` varchar(255) NOT NULL,
  `status` int(11) NOT NULL COMMENT '0 -> pending\r\n1 -> accepted\r\n2 -> rejected'
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- Dumping data for table `requests`
--

INSERT INTO `requests` (`id`, `code`, `user_email`, `appointment_code`, `status`) VALUES
(51, '16523', 'User@gmail.com', 'test1', 1),
(52, '285e8', 'User@gmail.com', 'test4', 1),
(53, 'b8e93', 'User@gmail.com', 'test4', 1),
(54, '09b8f', 'User@gmail.com', 'test4', 1),
(55, '9cc17', 'User@gmail.com', 'test4', 1),
(56, '7cf51', 'User@gmail.com', 'test4', 1),
(57, '3b602', 'User@gmail.com', 'test4', 1),
(58, '75525', 'User@gmail.com', 'test4', 1),
(59, '71cb0', 'User@gmail.com', 'test4', 1),
(60, '7e837', 'User@gmail.com', 'test4', 1),
(61, '6788c', 'User@gmail.com', 'test4', 1),
(62, 'f5b26', 'User@gmail.com', 'test4', 1),
(63, '18925', 'User@gmail.com', 'test4', 1);

-- --------------------------------------------------------

--
-- Table structure for table `search_history`
--

CREATE TABLE `search_history` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `search` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- Dumping data for table `search_history`
--

INSERT INTO `search_history` (`id`, `user_id`, `search`) VALUES
(32, 43, 'test1'),
(33, 43, 'test2'),
(34, 43, 'test3'),
(35, 43, 'test4');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `image_url` varchar(255) NOT NULL,
  `role` tinyint(1) NOT NULL DEFAULT '0' COMMENT '0 -> traveller\r\n1 -> admin',
  `status` tinyint(1) NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password`, `token`, `image_url`, `role`, `status`) VALUES
(42, 'AdminAcc', 'Admin@gmail.com', '$2b$08$tO2pXfNZv/WjZ0y0l1plDO27RnaKpvjpInFC6urX8ND3r7CTf0SMe', '31ac4b9b24e8aa7c39045fac37de1cca', '1683581591703.png', 1, 1),
(43, 'UserAcc', 'User@gmail.com', '$2b$08$aWglO.4GRyq00SLgwIa2LOh9S0aORKFRXaUtGXWDmQBrou0TRufbm', 'f533b54bb50cbb254be55581b3c07fa4', '1683581726504.jpg', 0, 1);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `appointments`
--
ALTER TABLE `appointments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `bus_constr_id` (`bus`),
  ADD KEY `source_constr_id` (`source`),
  ADD KEY `dest_constr_id` (`destination`);

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `email_constr_book` (`user_email`),
  ADD KEY `code_constr_book` (`appointment_code`);

--
-- Indexes for table `busses`
--
ALTER TABLE `busses`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `destinations`
--
ALTER TABLE `destinations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`,`name`);

--
-- Indexes for table `requests`
--
ALTER TABLE `requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `email_constr` (`user_email`),
  ADD KEY `code_constr` (`appointment_code`);

--
-- Indexes for table `search_history`
--
ALTER TABLE `search_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `id_constr` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `appointments`
--
ALTER TABLE `appointments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=59;

--
-- AUTO_INCREMENT for table `bookings`
--
ALTER TABLE `bookings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `busses`
--
ALTER TABLE `busses`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `destinations`
--
ALTER TABLE `destinations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `requests`
--
ALTER TABLE `requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=64;

--
-- AUTO_INCREMENT for table `search_history`
--
ALTER TABLE `search_history`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=36;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=44;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `appointments`
--
ALTER TABLE `appointments`
  ADD CONSTRAINT `bus_constr_id` FOREIGN KEY (`bus`) REFERENCES `busses` (`code`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `dest_constr_id` FOREIGN KEY (`destination`) REFERENCES `destinations` (`code`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `source_constr_id` FOREIGN KEY (`source`) REFERENCES `destinations` (`code`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `code_constr_book` FOREIGN KEY (`appointment_code`) REFERENCES `appointments` (`code`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `email_constr_book` FOREIGN KEY (`user_email`) REFERENCES `users` (`email`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `requests`
--
ALTER TABLE `requests`
  ADD CONSTRAINT `code_constr` FOREIGN KEY (`appointment_code`) REFERENCES `appointments` (`code`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `email_constr` FOREIGN KEY (`user_email`) REFERENCES `users` (`email`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `search_history`
--
ALTER TABLE `search_history`
  ADD CONSTRAINT `id_constr` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

-- WeaveMaster Clean Tenant Database Template
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE `beam_statuses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`status` varchar(64) NOT NULL,
	CONSTRAINT `beam_statuses_id` PRIMARY KEY(`id`),
	CONSTRAINT `beam_statuses_status_unique` UNIQUE(`status`)
);;

CREATE TABLE `beam_transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trans_type` varchar(255) NOT NULL,
	`trans_date` varchar(255) NOT NULL,
	`trans_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`beam_no` varchar(255),
	`party` varchar(255),
	`yarn_count` varchar(255),
	`ends` int,
	`length` double,
	`weight` double,
	`from_location` varchar(255),
	`to_location` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `beam_transactions_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `beams` (
	`id` int AUTO_INCREMENT NOT NULL,
	`beam_no` varchar(255) NOT NULL,
	`type` varchar(64) NOT NULL,
	`party_trade` varchar(255),
	`code_conv` varchar(255),
	`status_loc` varchar(255),
	`szg_party` varchar(255),
	`contract_no` varchar(64),
	`product` varchar(255),
	`yarn_count` varchar(255),
	`ends` int,
	`length` double,
	`weight` double,
	`shed` varchar(64),
	`loom_no` int,
	`set_no` varchar(255),
	`beam_set_no` varchar(255),
	`set_status` varchar(255),
	`br_vno` varchar(255),
	`br_date` varchar(255),
	`kn_vno` varchar(255),
	`kn_date` varchar(255),
	`status_wrk` varchar(64) NOT NULL DEFAULT 'EMPTY',
	`received_date` varchar(255),
	CONSTRAINT `beams_id` PRIMARY KEY(`id`),
	CONSTRAINT `beams_beam_no_unique` UNIQUE(`beam_no`)
);;

CREATE TABLE `branch_opening` (
	`id` int AUTO_INCREMENT NOT NULL,
	`branch_code` varchar(255) NOT NULL,
	`branch_name` varchar(255) NOT NULL,
	`address` text,
	`city` varchar(255),
	`phone` varchar(255),
	`fy_code` varchar(64) NOT NULL,
	`opening_date` varchar(255) NOT NULL,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `branch_opening_id` PRIMARY KEY(`id`),
	CONSTRAINT `branch_opening_branch_code_unique` UNIQUE(`branch_code`)
);;

CREATE TABLE `chart_define` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`description` varchar(255) NOT NULL,
	`srno` int,
	CONSTRAINT `chart_define_id` PRIMARY KEY(`id`),
	CONSTRAINT `chart_define_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `chart_of_accounts` (
	`code` varchar(64) NOT NULL,
	`code_head` varchar(255) NOT NULL,
	`code_auto` varchar(255) NOT NULL DEFAULT '0',
	`level` int NOT NULL,
	`description` varchar(255) NOT NULL,
	`desc_short` varchar(255),
	`address` text,
	`city` varchar(255),
	`phone` varchar(255),
	`mobile` varchar(255),
	`fax` varchar(255),
	`email` varchar(255),
	`gst_no` varchar(255),
	`ntn` varchar(255),
	`nic` varchar(255),
	`credit_limit` double,
	`remarks` text,
	`contact_person_1` varchar(255),
	`contact_desig_1` varchar(255),
	`contact_no_1` varchar(255),
	`contact_person_2` varchar(255),
	`contact_desig_2` varchar(255),
	`contact_no_2` varchar(255),
	`contact_person_3` varchar(255),
	`contact_desig_3` varchar(255),
	`contact_no_3` varchar(255),
	`bs_code` int,
	`pl_code` int,
	`status` varchar(64) NOT NULL DEFAULT 'R',
	CONSTRAINT `chart_of_accounts_code` PRIMARY KEY(`code`)
);;

CREATE TABLE `chart_parts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(64) NOT NULL,
	`description` varchar(255) NOT NULL,
	`category` varchar(255),
	`unit` varchar(255) NOT NULL DEFAULT 'PCS',
	`min_stock` double NOT NULL DEFAULT 0,
	`current_stock` double NOT NULL DEFAULT 0,
	`avg_cost` double NOT NULL DEFAULT 0,
	`last_purchase_date` varchar(255),
	`location` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `chart_parts_id` PRIMARY KEY(`id`),
	CONSTRAINT `chart_parts_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `cheque_books` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`bank_acc` varchar(255) NOT NULL,
	`account_no` varchar(255),
	`prefix` varchar(255),
	`start_no` int NOT NULL,
	`leaves` int NOT NULL,
	`status` varchar(64) NOT NULL DEFAULT 'ACTIVE',
	`created_at` varchar(255),
	CONSTRAINT `cheque_books_id` PRIMARY KEY(`id`),
	CONSTRAINT `cheque_books_name_unique` UNIQUE(`name`)
);;

CREATE TABLE `cheque_status` (
	`id` int AUTO_INCREMENT NOT NULL,
	`chq_no` varchar(64) NOT NULL,
	`status` varchar(64) NOT NULL,
	`note` varchar(255),
	`updated_at` varchar(255),
	CONSTRAINT `cheque_status_id` PRIMARY KEY(`id`),
	CONSTRAINT `cheque_status_chq_no_unique` UNIQUE(`chq_no`)
);;

CREATE TABLE `cities` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	CONSTRAINT `cities_id` PRIMARY KEY(`id`),
	CONSTRAINT `cities_name_unique` UNIQUE(`name`)
);;

CREATE TABLE `company_profile` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`address` text,
	`city` varchar(255),
	`phone` varchar(255),
	`email` varchar(255),
	`ntn` varchar(255),
	`gst_no` varchar(255),
	`logo_data_url` text,
	`current_fy` varchar(64) NOT NULL,
	`fy_start` varchar(255) NOT NULL,
	`fy_end` varchar(255) NOT NULL,
	CONSTRAINT `company_profile_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `company_units` (
	`code` varchar(64) NOT NULL,
	`srno` int,
	`description` varchar(255) NOT NULL,
	CONSTRAINT `company_units_code` PRIMARY KEY(`code`)
);;

CREATE TABLE `contracts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_no` varchar(64) NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`type` varchar(64) NOT NULL,
	`party` varchar(255) NOT NULL,
	`broker` varchar(255),
	`product` varchar(255),
	`quantity` double,
	`rate` double,
	`amount` double,
	`unit` varchar(255),
	`contract_date` varchar(255),
	`delivery_date` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'A',
	`remarks` text,
	CONSTRAINT `contracts_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_contracts_no_fy` UNIQUE(`contract_no`,`fy_code`)
);;

CREATE TABLE `cost_centers` (
	`code` int NOT NULL,
	`description` varchar(255) NOT NULL,
	`level` int NOT NULL DEFAULT 1,
	`parent_code` int,
	CONSTRAINT `cost_centers_code` PRIMARY KEY(`code`)
);;

CREATE TABLE `daily_production` (
	`id` int AUTO_INCREMENT NOT NULL,
	`production_date` varchar(64) NOT NULL,
	`shed` varchar(64) NOT NULL,
	`shift` varchar(64) NOT NULL,
	`loom_no` int NOT NULL,
	`contract_no` varchar(64),
	`grey_code` varchar(255),
	`meters` double NOT NULL DEFAULT 0,
	`picks` double NOT NULL DEFAULT 0,
	`grade_a` double NOT NULL DEFAULT 0,
	`grade_b` double NOT NULL DEFAULT 0,
	`grade_c` double NOT NULL DEFAULT 0,
	`rejection` double NOT NULL DEFAULT 0,
	`rpm` int,
	`efficiency` double,
	`weaver_name` varchar(255),
	`folding_stock` double,
	`set_no` varchar(255),
	`looms` int,
	`grade` varchar(255),
	`remarks` text,
	`lv_no` int,
	`mm_than_sr_no` varchar(255),
	`a_count` double,
	`b_count` double,
	`c_count` double,
	`ppc` double,
	`total_count` double,
	`rej` double,
	`beam_set_no` varchar(255),
	`wast_wt_kg` double,
	`beam_no` varchar(255),
	`ends` int,
	`b_length` double,
	`rcvd_mtr` double,
	`diff` double,
	`shrinkage` double,
	`prod_diff` double,
	`product_quality` varchar(255),
	`product_brand` varchar(255),
	`salvage` varchar(255),
	`conv_cont_party` varchar(255),
	`beam_cont_party` varchar(255),
	`szg_party` varchar(255),
	`shift_incharge` varchar(255),
	`tm` double,
	`pm` double,
	`a_shift` double,
	`b_shift` double,
	`c_shift` double,
	`shift_1` double,
	`shift_2` double,
	`shift_3` double,
	`no_of_widths` int,
	`prd_code` varchar(255),
	`lot_no` varchar(255),
	`tor_own` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `daily_production_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_daily_prod_date_shed_shift_loom` UNIQUE(`production_date`,`shed`,`shift`,`loom_no`)
);;

CREATE TABLE `do_party_chart` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`name_short` varchar(255),
	`cell` varchar(255),
	`phone` varchar(255),
	CONSTRAINT `do_party_chart_id` PRIMARY KEY(`id`),
	CONSTRAINT `do_party_chart_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `end_of_day_images` (
	`id` int AUTO_INCREMENT NOT NULL,
	`img_date` varchar(64) NOT NULL,
	`category` varchar(255),
	`img` varchar(255) NOT NULL,
	`remarks` text,
	`uploaded_by` int,
	`created_at` varchar(255) NOT NULL,
	CONSTRAINT `end_of_day_images_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_godown_stock` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`v_date` varchar(64) NOT NULL,
	`kp_no` varchar(255),
	`type` varchar(64) NOT NULL DEFAULT 'STOCK',
	`purchase_party` varchar(255),
	`gdn_party` varchar(255),
	`cont_no` varchar(255),
	`pur_cont_no` varchar(255),
	`conv_cont_wvg` varchar(255),
	`contact_quality` varchar(255),
	`dsp_quality` varchar(255),
	`than` int,
	`meter` double,
	`el_cumi_num` int,
	`el_cumi_den` int,
	`kami_mtr` double,
	`rate_conversion` double,
	`term` varchar(255),
	`days` int,
	`rate_sal` double,
	`sal_cont_no` varchar(255),
	`grey_sale_cont` varchar(255),
	`kaat_percent` double,
	`el_meter` double,
	`el_meter_mode` varchar(255),
	`net_meter` double,
	`checkery` double,
	`commission` double,
	`total` double,
	`balance` double,
	`profit_per_mtr` double,
	`profit_amt` double,
	`printing_name` varchar(255),
	`broker_name` varchar(255),
	`remarks` text,
	`img_hash` varchar(255),
	`conv_grey_type` varchar(255),
	`rate` double,
	`sal_avg_rate` double,
	`pending_finance` varchar(255),
	`status_ok` varchar(64),
	`due_date` varchar(64),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_godown_stock_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_godown_stock_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `ext_godown_stock_count` (
	`id` int AUTO_INCREMENT NOT NULL,
	`stock_id` int NOT NULL,
	`code` varchar(64),
	`type` varchar(64),
	`cal_count` double,
	`ends` int,
	`rate_per_lbs` double,
	`wt_per_mtr` double,
	`cost_per_mtr` double,
	`tot_lbs` double,
	CONSTRAINT `ext_godown_stock_count_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_godown_stock_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`stock_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`than` int,
	`mtr` double,
	`status` varchar(64),
	CONSTRAINT `ext_godown_stock_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_grey_conv_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cont_no` varchar(255) NOT NULL,
	`l_cont_no` int,
	`cont_date` varchar(255) NOT NULL,
	`exp_date` varchar(64),
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`type` varchar(64) NOT NULL DEFAULT 'CONV',
	`party` varchar(255),
	`weave_frame` varchar(255),
	`selv_type` varchar(255),
	`slv_name` varchar(255),
	`qty_mtr` double,
	`cost_lakhai_border_mtr` double,
	`rate_per_pick` double,
	`rate_mtr` double,
	`conv_rate_per_mtr` double,
	`gray_rate_per_mtr` double,
	`loom_type` varchar(255),
	`broker` varchar(255),
	`rate_pick` double,
	`design_no` varchar(255),
	`gray_qlty_code` varchar(255),
	`img` varchar(255),
	`wrp_wt_40` double,
	`wft_wt_40` double,
	`weight_40` double,
	`remarks` text,
	`read` double,
	`pick` double,
	`width` double,
	`find_design` varchar(255),
	`gray_code` varchar(255),
	`find_contract` varchar(255),
	`warp_wt_per_mtr` double,
	`weft_wt_per_mtr` double,
	`wt_per_mtr` double,
	`warp_cost_per_mtr` double,
	`weft_cost_per_mtr` double,
	`cost_per_mtr` double,
	`rate_per_mtr_1` double,
	`rate_per_mtr_2` double,
	`product_name` varchar(255),
	`product_quality` varchar(255),
	`season_type` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_grey_conv_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_grey_conv_contract_cont_no_unique` UNIQUE(`cont_no`)
);;

CREATE TABLE `ext_grey_conv_warp` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`count` varchar(255),
	`descr` varchar(255),
	`brand` varchar(255),
	`cal_count` double,
	`ends` int,
	`wt_per_mtr` double,
	`rate_per_lbs` double,
	`cost_per_mtr` double,
	CONSTRAINT `ext_grey_conv_warp_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_grey_conv_weft` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`count` varchar(255),
	`descr` varchar(255),
	`brand` varchar(255),
	`cal_count` double,
	`ends` int,
	`wt_per_mtr` double,
	`rate_per_lbs` double,
	`cost_per_mtr` double,
	CONSTRAINT `ext_grey_conv_weft_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_grey_pur_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_no` varchar(64) NOT NULL,
	`l_cont_no` int,
	`contract_date` varchar(255) NOT NULL,
	`exp_date` varchar(64),
	`party_ref_no` varchar(255),
	`party` varchar(255),
	`broker` varchar(255),
	`brokag_percentage` double,
	`per_mtr` double,
	`grey_code` varchar(255),
	`weave` varchar(255),
	`salvage` varchar(255),
	`quantity_mtr` double,
	`rate_per_mtr` double,
	`amount` double,
	`special_inst` varchar(255),
	`payment_term` varchar(255),
	`delivery_term` varchar(255),
	`remarks` text,
	`ext_mtr` double,
	`ext_date` varchar(255),
	`gst_rate` double,
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_grey_pur_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_grey_pur_contract_contract_no_unique` UNIQUE(`contract_no`)
);;

CREATE TABLE `ext_grey_pur_contract_delivery` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`delivery_date` varchar(255),
	`meters` double,
	`location` varchar(255),
	CONSTRAINT `ext_grey_pur_contract_delivery_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_grey_sal_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_no` varchar(64) NOT NULL,
	`l_cont_no` int,
	`contract_date` varchar(255) NOT NULL,
	`exp_date` varchar(64),
	`party_ref_no` varchar(255),
	`party` varchar(255),
	`broker` varchar(255),
	`brokag_per_bag` double,
	`per_mtr` double,
	`grey_code` varchar(255),
	`construction` varchar(255),
	`weave` varchar(255),
	`salvage` varchar(255),
	`read` int,
	`pick` int,
	`width` double,
	`warp_cost_per_mtr` double,
	`weft_cost_per_mtr` double,
	`conv_calculate` double,
	`selvage_rate` double,
	`total_cost_rate` double,
	`quantity_mtr` double,
	`rate_per_mtr` double,
	`amount` double,
	`days` int,
	`special_inst` varchar(255),
	`payment_term` varchar(255),
	`delivery_term` varchar(255),
	`remarks` text,
	`ext_mtr` double,
	`ext_date` varchar(255),
	`gst_rate` double,
	`img` varchar(255),
	`loom_type` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_grey_sal_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_grey_sal_contract_contract_no_unique` UNIQUE(`contract_no`)
);;

CREATE TABLE `ext_grey_sal_contract_delivery` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`delivery_date` varchar(255),
	`meters` double,
	`location` varchar(255),
	CONSTRAINT `ext_grey_sal_contract_delivery_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_grey_sal_contract_warp` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`count` varchar(255),
	`descr` varchar(255),
	`brand` varchar(255),
	`cal_count` double,
	`ends` int,
	`wt_per_mtr` double,
	`rate_per_lbs` double,
	`cost_per_mtr` double,
	CONSTRAINT `ext_grey_sal_contract_warp_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_grey_sal_contract_weft` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`count` varchar(255),
	`descr` varchar(255),
	`brand` varchar(255),
	`cal_count` double,
	`ends` int,
	`wt_per_mtr` double,
	`rate_per_lbs` double,
	`cost_per_mtr` double,
	CONSTRAINT `ext_grey_sal_contract_weft_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_grey_transfer` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`v_date` varchar(64) NOT NULL,
	`grey_type` varchar(255) NOT NULL DEFAULT 'FRS',
	`party_from` varchar(255),
	`quality_from` varchar(255),
	`than` int,
	`meters` double,
	`stock_than` int,
	`stock_mtr` double,
	`party_to` varchar(255),
	`quality_to` varchar(255),
	`remarks` text,
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_grey_transfer_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_grey_transfer_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `ext_kachi_parchi` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`v_date` varchar(64) NOT NULL,
	`kp_no` varchar(255),
	`type` varchar(64) NOT NULL DEFAULT 'STOCK',
	`purchase_party` varchar(255),
	`cont_no` varchar(255),
	`sal_date` varchar(255),
	`sale_party` varchar(255),
	`dsp_quality` varchar(255),
	`quality_print` varchar(255),
	`than` int,
	`meter` double,
	`conv_rate` double,
	`grey_rate` double,
	`stock_than` int,
	`stock_mtr` double,
	`avg` double,
	`rate_pur` double,
	`rate_sal` double,
	`el_cumi_num` int,
	`el_cumi_den` int,
	`bad_cumi_num` int,
	`bad_cumi_den` int,
	`el_meter` double,
	`baad_meter` double,
	`total_el_bad_mtrs` double,
	`printing_name` varchar(255),
	`broker_name` varchar(255),
	`remarks` text,
	`term` varchar(255),
	`due_date` varchar(64),
	`pp_vno` varchar(255),
	`img_no` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_kachi_parchi_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_kachi_parchi_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `ext_kachi_parchi_count` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parchi_id` int NOT NULL,
	`code` varchar(64),
	`type` varchar(64),
	`cal_count` double,
	`ends` int,
	`rate_per_lbs` double,
	`wt_per_mtr` double,
	`cost_per_mtr` double,
	`tot_lbs` double,
	CONSTRAINT `ext_kachi_parchi_count_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_kachi_parchi_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parchi_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`than` int,
	`mtr` double,
	`gdn_line_id` int,
	CONSTRAINT `ext_kachi_parchi_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_packi_parchi` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`purchase_party` varchar(255),
	`kp_no` varchar(255),
	`kp_all` varchar(255),
	`pp_no` varchar(255),
	`pp_date` varchar(255),
	`quality` varchar(255),
	`quality_print` varchar(255),
	`meter_re` double,
	`meter_kam` double,
	`meter_net` double,
	`than` int,
	`kp_meter` double,
	`broker_name` varchar(255),
	`broker_percent` double,
	`meter_fine_num` int,
	`meter_fine_den` int,
	`grey_rate` double,
	`wokc` double,
	`wkc_brk` double,
	`el_cumi_num` int,
	`el_cumi_den` int,
	`el_meter` double,
	`el_meter_mode` varchar(255),
	`type` varchar(64),
	`kaat_percent` double,
	`checkery` double,
	`commission` double,
	`conv_cont_no` varchar(255),
	`sale_party` varchar(255),
	`conv_cont_no_sale` varchar(255),
	`conv_rate` double,
	`conv_amount` double,
	`conv_cont_sale2` varchar(255),
	`commission_sale` double,
	`grey_rate_kp` double,
	`kaat_percent_sale` double,
	`checkery_sale` double,
	`broker_name_sale` varchar(255),
	`broker_percent_sale` double,
	`remarks` text,
	`sal_amt_diff` double,
	`woc` double,
	`wc` double,
	`wck` double,
	`printing_name` varchar(255),
	`commission_total` double,
	`diff` double,
	`term_sal` varchar(255),
	`due_date` varchar(64),
	`type_rej` varchar(255),
	`img_no` varchar(255),
	`pending_finance` varchar(255),
	`kp_id` int,
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_packi_parchi_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_packi_parchi_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `ext_packi_parchi_bag` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parchi_id` int NOT NULL,
	`section` varchar(255) NOT NULL,
	`quality` varchar(255),
	`wt_per_meter` double,
	`bags` double,
	`rate` double,
	`amount` double,
	CONSTRAINT `ext_packi_parchi_bag_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_packi_parchi_count` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parchi_id` int NOT NULL,
	`code` varchar(64),
	`descr` varchar(255),
	`brand` varchar(255),
	`type` varchar(64),
	`cal_count` double,
	`ends` int,
	`rate_per_lbs` double,
	`wt_per_mtr` double,
	`cost_per_mtr` double,
	`tot_lbs` double,
	CONSTRAINT `ext_packi_parchi_count_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_yarn_pur_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cont_no` varchar(255) NOT NULL,
	`l_cont_no` int,
	`cont_date` varchar(255) NOT NULL,
	`expd_date` varchar(255),
	`refno` varchar(255),
	`party_code` varchar(64),
	`broker` varchar(255),
	`age_percent` double,
	`brokage_per_bag` double,
	`count_code` varchar(64),
	`ratio` varchar(255),
	`brand` varchar(255),
	`qty_bags` double,
	`qty_lbs` double,
	`rate_per_lbs` double,
	`amount` double,
	`days` int,
	`remarks` text,
	`img` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_yarn_pur_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_yarn_pur_contract_cont_no_unique` UNIQUE(`cont_no`)
);;

CREATE TABLE `ext_yarn_pur_contract_delivery` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`delivery_date` varchar(255),
	`do_no` varchar(255),
	`bags` double,
	`ycd_dlv_loc` varchar(255),
	CONSTRAINT `ext_yarn_pur_contract_delivery_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_yarn_pur_voucher` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`v_date` varchar(64) NOT NULL,
	`type` varchar(64) NOT NULL DEFAULT 'PUR',
	`posting` varchar(255) NOT NULL DEFAULT 'N',
	`loom_type` varchar(255),
	`bm_party` varchar(255),
	`party` varchar(255),
	`broker` varchar(255),
	`term` varchar(255) NOT NULL DEFAULT 'CASH',
	`due_date` varchar(64),
	`img` varchar(255),
	`cont` varchar(255),
	`pur` double,
	`bal` double,
	`sal_avg_rate` double,
	`pur_avg_rate` double,
	`percent` double,
	`per_bag` double,
	`rkd` double,
	`lot_no` varchar(255),
	`pending_finance` varchar(255),
	`status_ok` varchar(64),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_yarn_pur_voucher_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_yarn_pur_voucher_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `ext_yarn_pur_voucher_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batch_no` varchar(255),
	`voucher_id` int NOT NULL,
	`cont_no` varchar(255),
	`count` varchar(255),
	`count_dot` varchar(255),
	`party_count` varchar(255),
	`bld` varchar(255),
	`pack` varchar(255),
	`brand` varchar(255),
	`do_no` varchar(255),
	`qty` double,
	`bag` double,
	`con` double,
	`lbs` double,
	`unit` varchar(255),
	`despatch_party` varchar(255),
	`rate` double,
	`rate_sv` double,
	CONSTRAINT `ext_yarn_pur_voucher_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_yarn_sal_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cont_no` varchar(255) NOT NULL,
	`l_cont_no` int,
	`cont_date` varchar(255) NOT NULL,
	`expd_date` varchar(255),
	`refno` varchar(255),
	`party_code` varchar(64),
	`broker` varchar(255),
	`brokage_percentage` double,
	`age_percent` double,
	`count_code` varchar(64),
	`ratio` varchar(255),
	`brand` varchar(255),
	`qty_bags` double,
	`qty_lbs` double,
	`rate_per_lbs` double,
	`amount` double,
	`days` int,
	`remarks` text,
	`img` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_yarn_sal_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_yarn_sal_contract_cont_no_unique` UNIQUE(`cont_no`)
);;

CREATE TABLE `ext_yarn_sal_contract_delivery` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`delivery_date` varchar(255),
	`bags` double,
	`ycd_dlv_loc` varchar(255),
	CONSTRAINT `ext_yarn_sal_contract_delivery_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ext_yarn_sal_voucher` (
	`lock_state` varchar(255) DEFAULT 'FINAL',
	`id` int AUTO_INCREMENT NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`v_date` varchar(64) NOT NULL,
	`type` varchar(64) NOT NULL DEFAULT 'SAL',
	`posting` varchar(255) NOT NULL DEFAULT 'N',
	`loom_type` varchar(255),
	`party` varchar(255),
	`broker` varchar(255),
	`term` varchar(255) NOT NULL DEFAULT 'CASH',
	`due_date` varchar(64),
	`img` varchar(255),
	`cont` varchar(255),
	`pur` double,
	`bal` double,
	`stock_bag` double,
	`stock_con` double,
	`stock_lbs` double,
	`rate_pv` double,
	`amt_pv` double,
	`pl` double,
	`avg_rate` double,
	`remarks` text,
	`pending_finance` varchar(255),
	`status_ok` varchar(64),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `ext_yarn_sal_voucher_id` PRIMARY KEY(`id`),
	CONSTRAINT `ext_yarn_sal_voucher_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `ext_yarn_sal_voucher_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`batch_no` varchar(255),
	`voucher_id` int NOT NULL,
	`cont_no` varchar(255),
	`count` varchar(255),
	`count_dot` varchar(255),
	`party_count` varchar(255),
	`bld` varchar(255),
	`pack` varchar(255),
	`brand` varchar(255),
	`do_no` varchar(255),
	`qty` double,
	`bag` double,
	`cons` double,
	`lbs` double,
	`unit` varchar(255),
	`despatch_party` varchar(255),
	`rate` double,
	`amt` double,
	`remarks` text,
	CONSTRAINT `ext_yarn_sal_voucher_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `fiscal_years` (
	`code` varchar(64) NOT NULL,
	`description` varchar(255) NOT NULL,
	`start_date` varchar(255) NOT NULL,
	`end_date` varchar(255) NOT NULL,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `fiscal_years_code` PRIMARY KEY(`code`)
);;

CREATE TABLE `grey_construction` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(64) NOT NULL,
	`description` varchar(255) NOT NULL,
	`reed` double,
	`pick` double,
	`width` double,
	`warp_count` varchar(255),
	`warp_2` varchar(255),
	`warp_3` varchar(255),
	`warp_4` varchar(255),
	`warp_5` varchar(255),
	`warp_6` varchar(255),
	`warp_7` varchar(255),
	`warp_8` varchar(255),
	`weft_count` varchar(255),
	`weft_2` varchar(255),
	`weft_3` varchar(255),
	`weft_4` varchar(255),
	`weft_5` varchar(255),
	`weft_6` varchar(255),
	`weft_7` varchar(255),
	`weft_8` varchar(255),
	`weave_type` varchar(255) NOT NULL DEFAULT 'PLAIN',
	`selvage` varchar(255),
	`blend` varchar(255),
	`gsm` double,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `grey_construction_id` PRIMARY KEY(`id`),
	CONSTRAINT `grey_construction_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `grey_despatch` (
	`id` int AUTO_INCREMENT NOT NULL,
	`despatch_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`despatch_date` varchar(255) NOT NULL,
	`party` varchar(255) NOT NULL,
	`party_code` int,
	`product` varchar(255),
	`meters` double,
	`rolls` int,
	`vehicle_no` varchar(255),
	`bilty_no` varchar(255),
	`gate_pass_no` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `grey_despatch_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `grey_dsp_chart` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`name_short` varchar(255),
	`cell` varchar(255),
	`phone` varchar(255),
	CONSTRAINT `grey_dsp_chart_id` PRIMARY KEY(`id`),
	CONSTRAINT `grey_dsp_chart_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `grey_paki_parchi` (
	`id` int AUTO_INCREMENT NOT NULL,
	`pp_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`pp_date` varchar(255) NOT NULL,
	`party` varchar(255) NOT NULL,
	`party_code` varchar(64),
	`grey_code` int,
	`loom_type` varchar(255),
	`qty_than` int,
	`qty_mtrs` double,
	`qty_mtrs_net` double,
	`grey_pick` int,
	`grey_width` double,
	`rate` double,
	`amount` double,
	`contract_no` varchar(64),
	`remarks` text,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `grey_paki_parchi_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_beam_contract_ext_ws` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cont_no` varchar(255) NOT NULL,
	`cont_date` varchar(255) NOT NULL,
	`exp_date` varchar(64),
	`party` varchar(255),
	`sizing_party` varchar(255),
	`warping_party` varchar(255),
	`converter_party` varchar(255),
	`wrp_code` varchar(255),
	`no_of_width` double,
	`prd_code` varchar(255),
	`vtype` varchar(64),
	`ends` double,
	`wt_per_mtr` double,
	`rate_per_beam` double,
	`rate_per_kg` double,
	`terms` varchar(255),
	`remarks` text,
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_beam_contract_ext_ws_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_beam_contract_ext_ws_cont_no_unique` UNIQUE(`cont_no`)
);;

CREATE TABLE `int_beam_contract_ext_ws_detail` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`count_code` varchar(64),
	`brand` varchar(255),
	`cal_count` double,
	`ends` double,
	`wt_per_mtr` double,
	CONSTRAINT `int_beam_contract_ext_ws_detail_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_daily_production` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`time` varchar(255),
	`shed_no` varchar(255),
	`folding_stock` double,
	`design_no` varchar(255),
	`set_no` varchar(255),
	`lot_no` varchar(255),
	`tor_own` varchar(255),
	`grade` varchar(255),
	`remarks` text,
	`prod_code` varchar(255),
	`no_of_widths` int,
	`conv_cont_party` varchar(255),
	`beam_cont_party` varchar(255),
	`szg_party` varchar(255),
	`product_quality` varchar(255),
	`product_brand` varchar(255),
	`product_slvag` varchar(255),
	`shift_incharge_tm` varchar(255),
	`shift_incharge_pm` varchar(255),
	`shift_incharge_a` varchar(255),
	`shift_incharge_b` varchar(255),
	`shift_incharge_c` varchar(255),
	`bill_no` varchar(255),
	`bill_date` varchar(255),
	`billing_status` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_daily_production_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_daily_production_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_daily_production_detail` (
	`id` int AUTO_INCREMENT NOT NULL,
	`production_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`detail_date` varchar(255),
	`a_prod` double,
	`b_prod` double,
	`c_prod` double,
	`total_prod` double,
	`prod_cnt` double,
	`prod_diff` double,
	`prod_add_factor` double,
	CONSTRAINT `int_daily_production_detail_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_daily_production_set` (
	`id` int AUTO_INCREMENT NOT NULL,
	`production_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`set_hash` varchar(255),
	`mm_than_sr_no` varchar(255),
	`a_count` double,
	`b_count` double,
	`c_count` double,
	`cp_count` double,
	`ppc_count` double,
	`total_count` double,
	`rej_count` double,
	`beam_set_no` varchar(255),
	`k_s_m_type` varchar(255),
	`k_s_m_date` varchar(255),
	`beam_status` varchar(255),
	`dlv_status` varchar(255),
	`wast_wt_kg` double,
	`beam_no` varchar(255),
	`loom_no` int,
	`cont_no` varchar(255),
	`ends` int,
	`b_length` double,
	`rcvd_mtr` double,
	`diff` double,
	`shrinkage` double,
	CONSTRAINT `int_daily_production_set_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_empty_beam_issue` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`trn_type` varchar(64),
	`status_type` varchar(255),
	`szg_wrp_party` varchar(255),
	`conv_party` varchar(255),
	`slip_no` varchar(255),
	`desp_loc` varchar(255),
	`gp_no` varchar(255),
	`veh_reg_no` varchar(255),
	`driver_name` varchar(255),
	`remarks` text,
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_empty_beam_issue_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_empty_beam_issue_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_empty_beam_issue_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`issue_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`beam_hash` varchar(255),
	`company_name` varchar(255),
	`empty_b_weight` double,
	CONSTRAINT `int_empty_beam_issue_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_empty_beam_return` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`trn_type` varchar(64) NOT NULL DEFAULT 'SZG',
	`status_type` varchar(255) NOT NULL DEFAULT 'EXT',
	`szg_wrp_party` varchar(255),
	`conv_party` varchar(255),
	`slip_no` varchar(255),
	`desp_loc` varchar(255),
	`gp_no` varchar(255),
	`veh_reg_no` varchar(255),
	`driver_name` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_empty_beam_return_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_empty_beam_return_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_empty_beam_return_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`return_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`beam_hash` varchar(255),
	`company_name` varchar(255),
	`empty_b_weight` double,
	CONSTRAINT `int_empty_beam_return_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_grey_conversion_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cont_no` varchar(255) NOT NULL,
	`l_cont_no` int,
	`cont_date` varchar(255) NOT NULL,
	`exp_date` varchar(64),
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`type` varchar(64) NOT NULL DEFAULT 'CONV',
	`party` varchar(255),
	`weave_frame` varchar(255),
	`selv_type` varchar(255),
	`slv_name` varchar(255),
	`qty_mtr` double,
	`cost_lakhai_border_mtr` double,
	`rate_per_pick` double,
	`rate_mtr` double,
	`conv_rate_per_mtr` double,
	`gray_rate_per_mtr` double,
	`loom_type` varchar(255),
	`broker` varchar(255),
	`rate_pick` double,
	`design_no` varchar(255),
	`gray_qlty_code` varchar(255),
	`img` varchar(255),
	`wrp_wt_40` double,
	`wft_wt_40` double,
	`weight_40` double,
	`remarks` text,
	`read` double,
	`pick` double,
	`width` double,
	`find_design` varchar(255),
	`gray_code` varchar(255),
	`find_contract` varchar(255),
	`warp_wt_per_mtr` double,
	`weft_wt_per_mtr` double,
	`wt_per_mtr` double,
	`warp_cost_per_mtr` double,
	`weft_cost_per_mtr` double,
	`cost_per_mtr` double,
	`rate_per_mtr_1` double,
	`rate_per_mtr_2` double,
	`product_name` varchar(255),
	`product_quality` varchar(255),
	`season_type` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_grey_conversion_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_grey_conversion_contract_cont_no_unique` UNIQUE(`cont_no`)
);;

CREATE TABLE `int_grey_conversion_warp` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`count` varchar(255),
	`descr` varchar(255),
	`brand` varchar(255),
	`cal_count` double,
	`ends` int,
	`wt_per_mtr` double,
	`rate_per_lbs` double,
	`cost_per_mtr` double,
	CONSTRAINT `int_grey_conversion_warp_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_grey_conversion_weft` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`count` varchar(255),
	`descr` varchar(255),
	`brand` varchar(255),
	`cal_count` double,
	`ends` int,
	`wt_per_mtr` double,
	`rate_per_lbs` double,
	`cost_per_mtr` double,
	CONSTRAINT `int_grey_conversion_weft_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_grey_despatch` (
	`lock_state` varchar(255) DEFAULT 'FINAL',
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`time` varchar(255),
	`v_no` varchar(255) NOT NULL,
	`l_no` int,
	`do_v_no_from` varchar(255),
	`do_v_no_to` varchar(255),
	`set_hash_all_than_prd_hash_set_hash` varchar(255),
	`despatch_to` varchar(255),
	`despatch_location` varchar(255),
	`despatch_from` varchar(255),
	`conv_cont_no` varchar(255),
	`post_lot_no` varchar(255),
	`shed_no` varchar(255),
	`party` varchar(255),
	`do_party` varchar(255),
	`than_qty` double,
	`conv_rate` double,
	`amnt` double,
	`gst` double,
	`further` double,
	`gp_no` varchar(255),
	`gp_date` varchar(255),
	`date_from` varchar(255),
	`date_to` varchar(255),
	`amt_tot` double,
	`ft_weave` varchar(255),
	`design_no` varchar(255),
	`lb_mtr` double,
	`enc_code` varchar(255),
	`supervisor` varchar(255),
	`vehicle_no` varchar(255),
	`driver` varchar(255),
	`trans_adda` varchar(255),
	`silvag_quality` varchar(255),
	`brkg_per_mtr` double,
	`age_percent` double,
	`comm` double,
	`product_brand` varchar(255),
	`loom_type` varchar(255),
	`blend` varchar(255),
	`grey_code` varchar(255),
	`width` double,
	`type` varchar(64) NOT NULL DEFAULT 'FRS',
	`remarks` text,
	`update_count_block` varchar(255),
	`bill_no` varchar(255),
	`bill_date` varchar(255),
	`billing_status` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_grey_despatch_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_grey_despatch_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_grey_despatch_dami` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`original_despatch_id` int,
	`pakki_parchi_id` int,
	`party` varchar(255),
	`do_party` varchar(255),
	`purchase_party` varchar(255),
	`sale_party` varchar(255),
	`sub_party` varchar(255),
	`cont_no` varchar(255),
	`sal_date` varchar(255),
	`dsp_quality` varchar(255),
	`dsp_quality_desc` varchar(255),
	`width` double,
	`product` varchar(255),
	`product_desc` varchar(255),
	`than` int,
	`mtrs` double,
	`rate` double,
	`rate_per` double,
	`rate_sal` double,
	`printing_name` varchar(255),
	`printing_location` varchar(255),
	`broker_name` varchar(255),
	`term` varchar(255),
	`remarks` text,
	`printed_at` varchar(255),
	`posted_by` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_grey_despatch_dami_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_grey_despatch_dami_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_grey_despatch_dami_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`dami_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`than` int NOT NULL DEFAULT 1,
	`mtrs` double,
	CONSTRAINT `int_grey_despatch_dami_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_grey_despatch_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`despatch_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`t_sr_no` int,
	`a` double,
	`b` double,
	`c` double,
	`cp` double,
	`rej` double,
	`cp_rej` double,
	`length_mtrs` double,
	CONSTRAINT `int_grey_despatch_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_grey_despatch_update_count` (
	`id` int AUTO_INCREMENT NOT NULL,
	`despatch_id` int NOT NULL,
	`count_code` varchar(64),
	`count_description` varchar(255),
	`type` varchar(64),
	`cal_count` double,
	`ends` int,
	`rate_per_lbs` double,
	`wt_per_mtr` double,
	`cost_per_mtr` double,
	`tot_lbs` double,
	`amount` double,
	`type_rej` varchar(255),
	CONSTRAINT `int_grey_despatch_update_count_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_knotting_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cont_no` varchar(255) NOT NULL,
	`cont_date` varchar(255) NOT NULL,
	`exp_date` varchar(64),
	`party` varchar(255),
	`type` varchar(64),
	`rate_per_ends` double,
	`rate_per_beam` double,
	`terms` varchar(255),
	`remarks` text,
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_knotting_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_knotting_contract_cont_no_unique` UNIQUE(`cont_no`)
);;

CREATE TABLE `int_knotting_sarning` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`party` varchar(255),
	`type` varchar(64),
	`rate_per_ends` double,
	`rate_per_beam` double,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`warp_cont_noyy` varchar(255),
	`find_date` varchar(255),
	`un_posted_bills` varchar(255),
	`del_bill` varchar(255),
	`billing_status` varchar(255),
	`bill_no` varchar(255),
	`bill_date` varchar(255),
	`billing_allowed` varchar(255),
	`warp_contnoyy` varchar(255),
	`rem` varchar(255),
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_knotting_sarning_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_knotting_sarning_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_knotting_sarning_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`knotting_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`beam_set_no` varchar(255),
	`set_no` varchar(255),
	`no_of_beam_hash` int,
	`beam_no` varchar(255),
	`beam_length` double,
	`issue_date` varchar(255),
	`k_date` varchar(255),
	`shd_hash` varchar(255),
	`lm_hash` varchar(255),
	`ext_shr_age` double,
	`dsp_type` varchar(255),
	`kn_cont_no` varchar(255),
	`ends` int,
	`amount` double,
	`extra_charger` double,
	`ext_amt` double,
	`net_amt` double,
	`wt` double,
	`mtr` double,
	`l_hash` varchar(255),
	`k_and_l` varchar(255),
	CONSTRAINT `int_knotting_sarning_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_warped_beam_receiving` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`time` varchar(255),
	`v_no` varchar(255) NOT NULL,
	`type` varchar(64) NOT NULL DEFAULT 'SZG',
	`gp_no` varchar(255),
	`lv_no` int,
	`freight_charges` double,
	`total_amount` double,
	`un_posted_bills` varchar(255),
	`del_bill` varchar(255),
	`bill_no` varchar(255),
	`bill_date` varchar(255),
	`bill_due_date` varchar(255),
	`billing_status` varchar(255),
	`beam_receiving_from` varchar(255),
	`beam_stock_loaded` varchar(255),
	`remarks_destination` varchar(255),
	`sizing_gp_no` varchar(255),
	`gp_date` varchar(255),
	`result_count_szg` varchar(255),
	`bm_sale_party` varchar(255),
	`sizing_cont_no` varchar(255),
	`gulley` double,
	`emt_bag` double,
	`shoper` double,
	`waste` double,
	`gatta` double,
	`head_cone_qty` double,
	`head_cone_kgs` double,
	`bags_qty` double,
	`bags_weight` double,
	`cones_qty` double,
	`cones_weight` double,
	`gulley_weight` double,
	`emt_bag_weight` double,
	`shoper_weight` double,
	`waste_weight` double,
	`gatta_weight` double,
	`total_amount_final` double,
	`gst_ftx` double,
	`net_weight_rate` double,
	`amt_tot` double,
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'RUNNING',
	CONSTRAINT `int_warped_beam_receiving_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_warped_beam_receiving_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_warped_beam_receiving_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`receiving_id` int NOT NULL,
	`r_date` varchar(255),
	`yarn_lot_no` varchar(255),
	`yarn_brand` varchar(255),
	`set_no` varchar(255),
	`beam_set_no` varchar(255),
	`beam_no` varchar(255),
	`beam_status` varchar(255),
	`beam_loaded_hnk` double,
	`empty_kg` double,
	`yarn_bms_net_lbs` double,
	`beam_length` double,
	`warping_cnt_no` varchar(255),
	`wt` double,
	`width` double,
	`ends` int,
	`rate` double,
	`length` double,
	`conv` double,
	`amount` double,
	`gp_no_line` varchar(255),
	CONSTRAINT `int_warped_beam_receiving_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_yarn_purchase_contract` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cont_no` varchar(255) NOT NULL,
	`l_cont_no` int,
	`cont_date` varchar(255) NOT NULL,
	`expd_date` varchar(255),
	`refno` varchar(255),
	`party_code` varchar(64),
	`broker` varchar(255),
	`age_percent` double,
	`brokage_per_bag` double,
	`count_code` varchar(64),
	`ratio` varchar(255),
	`brand` varchar(255),
	`qty_bags` double,
	`qty_lbs` double,
	`rate_per_lbs` double,
	`delivery_place` varchar(255),
	`amount` double,
	`days` int,
	`remarks` text,
	`img` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'R',
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_yarn_purchase_contract_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_yarn_purchase_contract_cont_no_unique` UNIQUE(`cont_no`)
);;

CREATE TABLE `int_yarn_purchase_contract_delivery` (
	`id` int AUTO_INCREMENT NOT NULL,
	`contract_id` int NOT NULL,
	`delivery_date` varchar(255),
	`do_no` varchar(255),
	`bags` double,
	`ycd_dlv_loc` varchar(255),
	CONSTRAINT `int_yarn_purchase_contract_delivery_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_yarn_receipt` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`time` varchar(255),
	`book_do_bilty_no` varchar(255),
	`do_date` varchar(255),
	`lgp_no` varchar(255),
	`gp_date` varchar(255),
	`party` varchar(255),
	`trn_type` varchar(64),
	`condition` varchar(255) NOT NULL DEFAULT 'FRS',
	`conv_cont_no` varchar(255),
	`pur_cont_no` varchar(255),
	`yarn_party_to` varchar(255),
	`time_to` varchar(255),
	`rate_per_lbs_to` double,
	`amount` double,
	`location_from` varchar(255),
	`img_block` varchar(255),
	`stock_bag` double,
	`stock_lbs` double,
	`count_code` varchar(64),
	`warp` varchar(255),
	`weft` varchar(255),
	`bags` double,
	`qty_lbs` double,
	`rate_per_lbs` double,
	`brand` varchar(255),
	`yarn_lot_no` varchar(255),
	`set_no` varchar(255),
	`ratio_text` varchar(255),
	`remarks` text,
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_yarn_receipt_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_yarn_receipt_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_yarn_receipt_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`receipt_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`carton_no` varchar(255),
	`gross_kgs` double,
	`net_kgs` double,
	`net_lbs` double,
	CONSTRAINT `int_yarn_receipt_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `int_yarn_transfer` (
	`id` int AUTO_INCREMENT NOT NULL,
	`v_date` varchar(64) NOT NULL,
	`v_no` varchar(255) NOT NULL,
	`lv_no` int,
	`type` varchar(64),
	`condition` varchar(255) NOT NULL DEFAULT 'FRS',
	`time` varchar(255),
	`transfer_from_party` varchar(255),
	`location_from` varchar(255),
	`transfer_to_party` varchar(255),
	`location_to` varchar(255),
	`stock_bag` double,
	`stock_lbs` double,
	`count_code` varchar(64),
	`qty_bags` double,
	`qty_lbs` double,
	`amount` double,
	`rate_per_lbs` double,
	`brand` varchar(255),
	`yarn_lot_no` varchar(255),
	`set_no` varchar(255),
	`img_block` varchar(255),
	`remarks` text,
	`rkd` double,
	`posted_date` varchar(255),
	`modified_date` varchar(255),
	CONSTRAINT `int_yarn_transfer_id` PRIMARY KEY(`id`),
	CONSTRAINT `int_yarn_transfer_v_no_unique` UNIQUE(`v_no`)
);;

CREATE TABLE `int_yarn_transfer_line` (
	`id` int AUTO_INCREMENT NOT NULL,
	`transfer_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`carton_no` varchar(255),
	`gross_kgs` double,
	`net_kgs` double,
	`net_lbs` double,
	CONSTRAINT `int_yarn_transfer_line_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `inventory_opening` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`item_type` varchar(64) NOT NULL,
	`item_code` varchar(255) NOT NULL,
	`description` varchar(255) NOT NULL,
	`opening_qty` double NOT NULL DEFAULT 0,
	`opening_rate` double NOT NULL DEFAULT 0,
	`opening_amount` double NOT NULL DEFAULT 0,
	`unit` varchar(255) NOT NULL DEFAULT 'KG',
	`location` varchar(255),
	`entry_date` varchar(64),
	`status` varchar(64) NOT NULL DEFAULT 'A',
	`voucher_no` varchar(255),
	`do_date` varchar(255),
	`pur_cont_no` varchar(255),
	`opn_party` varchar(255),
	`conv_cont_no` varchar(255),
	`ratio` varchar(255),
	`qty_warp` double,
	`qty_weft` double,
	`qty_bags` double,
	`brand` varchar(255),
	`remarks` text,
	`gray_width` double,
	`weave` varchar(255),
	`design_no` varchar(255),
	`loom_type` varchar(255),
	`lv_no` varchar(255),
	`gray_construction` varchar(255),
	`product_name` varchar(255),
	`blend` varchar(255),
	`than` double,
	`rejection` double,
	`net_mtr` double,
	`set_no` varchar(255),
	`beam_set_no` varchar(255),
	`beam_no` varchar(255),
	`wrp_cont` varchar(255),
	`warp_sizing_party` varchar(255),
	`conv_party` varchar(255),
	`dlv_status` varchar(255),
	CONSTRAINT `inventory_opening_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `knotting_transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trans_date` varchar(255) NOT NULL,
	`trans_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`contract_no` varchar(64),
	`beam_no` varchar(255),
	`trans_type` varchar(255) NOT NULL,
	`weaver` varchar(255),
	`loom_no` int,
	`rate` double,
	`amount` double,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `knotting_transactions_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `locations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`description` varchar(255) NOT NULL,
	`type` varchar(64) NOT NULL DEFAULT 'GREY',
	CONSTRAINT `locations_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_locations_code_type` UNIQUE(`code`,`type`)
);;

CREATE TABLE `looms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`loom_no` int NOT NULL,
	`shed` varchar(64) NOT NULL,
	`type` varchar(64) NOT NULL,
	`make` varchar(255),
	`width` double,
	`rpm` int,
	`act_rpm` int,
	`weaver_name` varchar(255),
	`group` varchar(255),
	`forman` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'A',
	`status_wrk` varchar(64),
	`current_contract` varchar(255),
	`current_product` varchar(255),
	`current_beam` varchar(255),
	CONSTRAINT `looms_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_looms_shed_loom_no` UNIQUE(`shed`,`loom_no`)
);;

CREATE TABLE `party_counts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`party_code` varchar(64) NOT NULL,
	`count_code` int NOT NULL,
	`rate_per_lbs` double,
	`cal_count_weft` double,
	`cal_count_warp` double,
	`status` varchar(64),
	`trn_type` varchar(64),
	`count_group` varchar(255),
	CONSTRAINT `party_counts_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_party_counts_party_count` UNIQUE(`party_code`,`count_code`)
);;

CREATE TABLE `period_locks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`module` varchar(64) NOT NULL,
	`locked_through` varchar(255) NOT NULL,
	`locked_by` int,
	`locked_at` varchar(255) NOT NULL,
	`remarks` text,
	CONSTRAINT `period_locks_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_period_locks_fy_module` UNIQUE(`fy_code`,`module`)
);;

CREATE TABLE `posting_accounts` (
	`key` varchar(255) NOT NULL,
	`acc_code` varchar(255) NOT NULL,
	`label` varchar(255) NOT NULL,
	`vtype` varchar(64),
	`updated_at` varchar(255),
	CONSTRAINT `posting_accounts_key` PRIMARY KEY(`key`)
);;

CREATE TABLE `production_hours` (
	`id` int AUTO_INCREMENT NOT NULL,
	`schedule_date` varchar(255) NOT NULL,
	`shed` varchar(64) NOT NULL,
	`shift` varchar(64) NOT NULL,
	`start_time` varchar(255) NOT NULL,
	`end_time` varchar(255) NOT NULL,
	`hours` double NOT NULL,
	`looms_running` int,
	`remarks` text,
	CONSTRAINT `production_hours_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `production_staff` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`level` int NOT NULL DEFAULT 1,
	`name` varchar(255) NOT NULL,
	`name_short` varchar(255),
	`cell` varchar(255),
	`phone` varchar(255),
	`shed` int,
	`shift` varchar(64),
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `production_staff_id` PRIMARY KEY(`id`),
	CONSTRAINT `production_staff_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`description` varchar(255) NOT NULL,
	`main_desc` varchar(255),
	`sub_desc` varchar(255),
	`main_code` int,
	`sub_code` int,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `products_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `products_main` (
	`code` int NOT NULL,
	`description` varchar(255) NOT NULL,
	CONSTRAINT `products_main_code` PRIMARY KEY(`code`)
);;

CREATE TABLE `products_sub` (
	`code` int NOT NULL,
	`description` varchar(255) NOT NULL,
	CONSTRAINT `products_sub_code` PRIMARY KEY(`code`)
);;

CREATE TABLE `quick_contracts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`party` varchar(255) NOT NULL,
	`grey_quality` varchar(255),
	`quantity` double,
	`rate` double,
	`notes` varchar(255),
	`status` varchar(64) NOT NULL DEFAULT 'PENDING',
	`created_by` varchar(255),
	`created_at` varchar(255) NOT NULL,
	CONSTRAINT `quick_contracts_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_adjustment_detail` (
	`id` int AUTO_INCREMENT NOT NULL,
	`adj_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`part_code` varchar(255) NOT NULL,
	`qty` double NOT NULL,
	`rate` double NOT NULL,
	`amount` double NOT NULL,
	`reason` varchar(255),
	CONSTRAINT `store_adjustment_detail_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_adjustments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`adj_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`adj_date` varchar(255) NOT NULL,
	`type` varchar(64) NOT NULL DEFAULT 'ADJ',
	`remarks` text,
	`item_count` int,
	`total_value` double,
	`approval_status` varchar(255) NOT NULL DEFAULT 'STORE',
	`audited_by` int,
	`audited_at` varchar(255),
	`posted_by` int,
	`posted_at` varchar(255),
	CONSTRAINT `store_adjustments_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_store_adj_fy_no` UNIQUE(`fy_code`,`adj_no`)
);;

CREATE TABLE `store_demand_detail` (
	`id` int AUTO_INCREMENT NOT NULL,
	`demand_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`part_code` varchar(255) NOT NULL,
	`qty` double NOT NULL,
	`rate` double NOT NULL,
	`amount` double NOT NULL,
	`cc_code` varchar(255),
	CONSTRAINT `store_demand_detail_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_demands` (
	`id` int AUTO_INCREMENT NOT NULL,
	`demand_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`demand_date` varchar(255) NOT NULL,
	`department` varchar(255) NOT NULL,
	`requested_by` varchar(255),
	`item_count` int,
	`total_amount` double,
	`status` varchar(64) NOT NULL DEFAULT 'P',
	`remarks` text,
	`approval_status` varchar(255) NOT NULL DEFAULT 'STORE',
	`audited_by` int,
	`audited_at` varchar(255),
	`posted_by` int,
	`posted_at` varchar(255),
	CONSTRAINT `store_demands_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_gatepass` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gatepass_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`gatepass_date` varchar(255) NOT NULL,
	`gatepass_type` varchar(255) NOT NULL,
	`party` varchar(255) NOT NULL,
	`vehicle_no` varchar(255),
	`purpose` varchar(255),
	`item_count` int,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `store_gatepass_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_grn` (
	`id` int AUTO_INCREMENT NOT NULL,
	`grn_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`grn_date` varchar(255) NOT NULL,
	`supplier` varchar(255) NOT NULL,
	`supplier_code` varchar(255),
	`invoice_no` varchar(255),
	`item_count` int,
	`total_amount` double,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	`approval_status` varchar(255) NOT NULL DEFAULT 'STORE',
	`audited_by` int,
	`audited_at` varchar(255),
	`posted_by` int,
	`posted_at` varchar(255),
	CONSTRAINT `store_grn_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_grn_detail` (
	`id` int AUTO_INCREMENT NOT NULL,
	`grn_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`part_code` varchar(255) NOT NULL,
	`qty` double NOT NULL,
	`rate_bill` double,
	`disc_per` double,
	`tax_per` double,
	`rate` double NOT NULL,
	`amount` double NOT NULL,
	CONSTRAINT `store_grn_detail_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_return_detail` (
	`id` int AUTO_INCREMENT NOT NULL,
	`return_id` int NOT NULL,
	`sr_no` int NOT NULL,
	`part_code` varchar(255) NOT NULL,
	`qty` double NOT NULL,
	`rate` double NOT NULL,
	`amount` double NOT NULL,
	CONSTRAINT `store_return_detail_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `store_returns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`return_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`return_date` varchar(255) NOT NULL,
	`department` varchar(255) NOT NULL,
	`returned_by` varchar(255),
	`item_count` int,
	`total_amount` double,
	`remarks` text,
	`approval_status` varchar(255) NOT NULL DEFAULT 'STORE',
	`audited_by` int,
	`audited_at` varchar(255),
	`posted_by` int,
	`posted_at` varchar(255),
	CONSTRAINT `store_returns_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_store_returns_fy_no` UNIQUE(`fy_code`,`return_no`)
);;

CREATE TABLE `system_locking` (
	`id` int AUTO_INCREMENT NOT NULL,
	`module` varchar(64) NOT NULL,
	`description` varchar(255) NOT NULL,
	`lock_date` varchar(255),
	`locked_by` varchar(255),
	CONSTRAINT `system_locking_id` PRIMARY KEY(`id`),
	CONSTRAINT `system_locking_module_unique` UNIQUE(`module`)
);;

CREATE TABLE `ticket_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticket_id` int NOT NULL,
	`author_user_id` int NOT NULL,
	`body` text NOT NULL,
	`created_at` varchar(255) NOT NULL,
	CONSTRAINT `ticket_comments_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `ticket_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticket_id` int NOT NULL,
	`actor_user_id` int NOT NULL,
	`action` varchar(255) NOT NULL,
	`from_value` varchar(255),
	`to_value` varchar(255),
	`created_at` varchar(255) NOT NULL,
	CONSTRAINT `ticket_history_id` PRIMARY KEY(`id`)
);;

CREATE TABLE `tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticket_no` varchar(255) NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` varchar(255),
	`type` varchar(64) NOT NULL,
	`priority` varchar(255) NOT NULL DEFAULT 'P3_NORMAL',
	`status` varchar(64) NOT NULL DEFAULT 'OPEN',
	`assignee_user_id` int,
	`reporter_user_id` int NOT NULL,
	`shed` varchar(64),
	`loom_no` int,
	`contract_no` varchar(64),
	`party_code` varchar(64),
	`grey_code` varchar(255),
	`beam_no` varchar(255),
	`labels` varchar(255),
	`img` varchar(255),
	`due_date` varchar(64),
	`created_at` varchar(255) NOT NULL,
	`updated_at` varchar(255) NOT NULL,
	`resolved_at` varchar(255),
	CONSTRAINT `tickets_id` PRIMARY KEY(`id`),
	CONSTRAINT `tickets_ticket_no_unique` UNIQUE(`ticket_no`)
);;

CREATE TABLE `trans_detail` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`vtype` varchar(64) NOT NULL,
	`vno` int NOT NULL,
	`srno` int NOT NULL,
	`acc_code` varchar(255) NOT NULL,
	`party_code` varchar(64),
	`cc_code` int,
	`narration` text,
	`debit` double NOT NULL DEFAULT 0,
	`credit` double NOT NULL DEFAULT 0,
	`chq_no` varchar(64),
	`chq_date` varchar(64),
	`img` varchar(255),
	`yarn_count` varchar(255),
	`cont_no` varchar(255),
	`status_ok` varchar(64),
	CONSTRAINT `trans_detail_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_trans_detail_fy_vtype_vno_srno` UNIQUE(`fy_code`,`vtype`,`vno`,`srno`)
);;

CREATE TABLE `trans_main` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`vtype` varchar(64) NOT NULL,
	`vno` int NOT NULL,
	`vdate` varchar(64) NOT NULL,
	`vdate_modified` varchar(255),
	`acc_code` varchar(255),
	`term` varchar(255),
	`ut_code` int,
	`narration` text,
	`vtime` varchar(255),
	`due_date` varchar(64),
	`exp_date` varchar(64),
	`trn_type` varchar(64),
	`img` varchar(255),
	`splitting` varchar(255),
	`balance_amount` double,
	CONSTRAINT `trans_main_id` PRIMARY KEY(`id`),
	CONSTRAINT `ux_trans_main_fy_vtype_vno` UNIQUE(`fy_code`,`vtype`,`vno`)
);;

CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`login` varchar(255) NOT NULL,
	`password` varchar(255) NOT NULL,
	`full_name` varchar(255) NOT NULL,
	`role_name` varchar(255) NOT NULL,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	`allowed_modules` text,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_login_unique` UNIQUE(`login`)
);;

CREATE TABLE `voucher_types` (
	`vtype` varchar(64) NOT NULL,
	`description` varchar(255) NOT NULL,
	`sort_order` int NOT NULL DEFAULT 0,
	CONSTRAINT `voucher_types_vtype` PRIMARY KEY(`vtype`)
);;

CREATE TABLE `weavers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`name_short` varchar(255),
	`address` text,
	`cell` varchar(255),
	`phone` varchar(255),
	CONSTRAINT `weavers_id` PRIMARY KEY(`id`),
	CONSTRAINT `weavers_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `yarn_blends` (
	`id` int AUTO_INCREMENT NOT NULL,
	`description` varchar(255) NOT NULL,
	CONSTRAINT `yarn_blends_id` PRIMARY KEY(`id`),
	CONSTRAINT `yarn_blends_description_unique` UNIQUE(`description`)
);;

CREATE TABLE `yarn_brands` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	CONSTRAINT `yarn_brands_id` PRIMARY KEY(`id`),
	CONSTRAINT `yarn_brands_name_unique` UNIQUE(`name`)
);;

CREATE TABLE `yarn_counts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`count_code` varchar(64) NOT NULL,
	`description` varchar(255) NOT NULL,
	`ply` int NOT NULL DEFAULT 1,
	`type` varchar(64) NOT NULL DEFAULT 'COTTON',
	`denier` double,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `yarn_counts_id` PRIMARY KEY(`id`),
	CONSTRAINT `yarn_counts_count_code_unique` UNIQUE(`count_code`)
);;

CREATE TABLE `yarn_fibers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` int NOT NULL,
	`type` varchar(64),
	`description` varchar(255) NOT NULL,
	`denier` varchar(255),
	`length` varchar(255),
	CONSTRAINT `yarn_fibers_id` PRIMARY KEY(`id`),
	CONSTRAINT `yarn_fibers_code_unique` UNIQUE(`code`)
);;

CREATE TABLE `yarn_transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`trans_type` varchar(255) NOT NULL,
	`trans_date` varchar(255) NOT NULL,
	`trans_no` int NOT NULL,
	`fy_code` varchar(64) NOT NULL,
	`party` varchar(255),
	`yarn_count` varchar(255),
	`bags` int,
	`weight_kg` double,
	`rate` double,
	`amount` double,
	`vehicle_no` varchar(255),
	`bilty_no` varchar(255),
	`from_location` varchar(255),
	`to_location` varchar(255),
	`remarks` text,
	`status` varchar(64) NOT NULL DEFAULT 'A',
	CONSTRAINT `yarn_transactions_id` PRIMARY KEY(`id`)
);;

ALTER TABLE `ext_godown_stock_count` ADD CONSTRAINT `ext_godown_stock_count_stock_id_ext_godown_stock_id_fk` FOREIGN KEY (`stock_id`) REFERENCES `ext_godown_stock`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_godown_stock_line` ADD CONSTRAINT `ext_godown_stock_line_stock_id_ext_godown_stock_id_fk` FOREIGN KEY (`stock_id`) REFERENCES `ext_godown_stock`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_grey_conv_warp` ADD CONSTRAINT `ext_grey_conv_warp_contract_id_ext_grey_conv_contract_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_grey_conv_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_grey_conv_weft` ADD CONSTRAINT `ext_grey_conv_weft_contract_id_ext_grey_conv_contract_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_grey_conv_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_grey_pur_contract_delivery` ADD CONSTRAINT `ext_grey_pur_contract_delivery_contract_id_ext_gre_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_grey_pur_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_grey_sal_contract_delivery` ADD CONSTRAINT `ext_grey_sal_contract_delivery_contract_id_ext_gre_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_grey_sal_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_grey_sal_contract_warp` ADD CONSTRAINT `ext_grey_sal_contract_warp_contract_id_ext_grey_sa_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_grey_sal_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_grey_sal_contract_weft` ADD CONSTRAINT `ext_grey_sal_contract_weft_contract_id_ext_grey_sa_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_grey_sal_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_kachi_parchi_count` ADD CONSTRAINT `ext_kachi_parchi_count_parchi_id_ext_kachi_parchi_id_fk` FOREIGN KEY (`parchi_id`) REFERENCES `ext_kachi_parchi`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_kachi_parchi_line` ADD CONSTRAINT `ext_kachi_parchi_line_parchi_id_ext_kachi_parchi_id_fk` FOREIGN KEY (`parchi_id`) REFERENCES `ext_kachi_parchi`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_packi_parchi_bag` ADD CONSTRAINT `ext_packi_parchi_bag_parchi_id_ext_packi_parchi_id_fk` FOREIGN KEY (`parchi_id`) REFERENCES `ext_packi_parchi`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_packi_parchi_count` ADD CONSTRAINT `ext_packi_parchi_count_parchi_id_ext_packi_parchi_id_fk` FOREIGN KEY (`parchi_id`) REFERENCES `ext_packi_parchi`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_yarn_pur_contract_delivery` ADD CONSTRAINT `ext_yarn_pur_contract_delivery_contract_id_ext_yar_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_yarn_pur_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_yarn_pur_voucher_line` ADD CONSTRAINT `ext_yarn_pur_voucher_line_voucher_id_ext_yarn_pur__er_id_fk` FOREIGN KEY (`voucher_id`) REFERENCES `ext_yarn_pur_voucher`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_yarn_sal_contract_delivery` ADD CONSTRAINT `ext_yarn_sal_contract_delivery_contract_id_ext_yar_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `ext_yarn_sal_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ext_yarn_sal_voucher_line` ADD CONSTRAINT `ext_yarn_sal_voucher_line_voucher_id_ext_yarn_sal__er_id_fk` FOREIGN KEY (`voucher_id`) REFERENCES `ext_yarn_sal_voucher`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_beam_contract_ext_ws_detail` ADD CONSTRAINT `int_beam_contract_ext_ws_detail_contract_id_int_be_ws_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `int_beam_contract_ext_ws`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_daily_production_detail` ADD CONSTRAINT `int_daily_production_detail_production_id_int_dail_on_id_fk` FOREIGN KEY (`production_id`) REFERENCES `int_daily_production`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_daily_production_set` ADD CONSTRAINT `int_daily_production_set_production_id_int_daily_p_on_id_fk` FOREIGN KEY (`production_id`) REFERENCES `int_daily_production`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_empty_beam_issue_line` ADD CONSTRAINT `int_empty_beam_issue_line_issue_id_int_empty_beam__ue_id_fk` FOREIGN KEY (`issue_id`) REFERENCES `int_empty_beam_issue`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_empty_beam_return_line` ADD CONSTRAINT `int_empty_beam_return_line_return_id_int_empty_bea_rn_id_fk` FOREIGN KEY (`return_id`) REFERENCES `int_empty_beam_return`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_grey_conversion_warp` ADD CONSTRAINT `int_grey_conversion_warp_contract_id_int_grey_conv_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `int_grey_conversion_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_grey_conversion_weft` ADD CONSTRAINT `int_grey_conversion_weft_contract_id_int_grey_conv_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `int_grey_conversion_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_grey_despatch_dami` ADD CONSTRAINT `int_grey_despatch_dami_original_despatch_id_int_gr_ch_id_fk` FOREIGN KEY (`original_despatch_id`) REFERENCES `int_grey_despatch`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_grey_despatch_dami` ADD CONSTRAINT `int_grey_despatch_dami_pakki_parchi_id_ext_packi_p_hi_id_fk` FOREIGN KEY (`pakki_parchi_id`) REFERENCES `ext_packi_parchi`(`id`) ON DELETE set null ON UPDATE no action;;

ALTER TABLE `int_grey_despatch_dami_line` ADD CONSTRAINT `int_grey_despatch_dami_line_dami_id_int_grey_despa_mi_id_fk` FOREIGN KEY (`dami_id`) REFERENCES `int_grey_despatch_dami`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_grey_despatch_line` ADD CONSTRAINT `int_grey_despatch_line_despatch_id_int_grey_despatch_id_fk` FOREIGN KEY (`despatch_id`) REFERENCES `int_grey_despatch`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_grey_despatch_update_count` ADD CONSTRAINT `int_grey_despatch_update_count_despatch_id_int_gre_ch_id_fk` FOREIGN KEY (`despatch_id`) REFERENCES `int_grey_despatch`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_knotting_sarning_line` ADD CONSTRAINT `int_knotting_sarning_line_knotting_id_int_knotting_ng_id_fk` FOREIGN KEY (`knotting_id`) REFERENCES `int_knotting_sarning`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_warped_beam_receiving_line` ADD CONSTRAINT `int_warped_beam_receiving_line_receiving_id_int_wa_ng_id_fk` FOREIGN KEY (`receiving_id`) REFERENCES `int_warped_beam_receiving`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_yarn_purchase_contract_delivery` ADD CONSTRAINT `int_yarn_purchase_contract_delivery_contract_id_in_ct_id_fk` FOREIGN KEY (`contract_id`) REFERENCES `int_yarn_purchase_contract`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_yarn_receipt_line` ADD CONSTRAINT `int_yarn_receipt_line_receipt_id_int_yarn_receipt_id_fk` FOREIGN KEY (`receipt_id`) REFERENCES `int_yarn_receipt`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `int_yarn_transfer_line` ADD CONSTRAINT `int_yarn_transfer_line_transfer_id_int_yarn_transfer_id_fk` FOREIGN KEY (`transfer_id`) REFERENCES `int_yarn_transfer`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `store_adjustment_detail` ADD CONSTRAINT `store_adjustment_detail_adj_id_store_adjustments_id_fk` FOREIGN KEY (`adj_id`) REFERENCES `store_adjustments`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `store_demand_detail` ADD CONSTRAINT `store_demand_detail_demand_id_store_demands_id_fk` FOREIGN KEY (`demand_id`) REFERENCES `store_demands`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `store_grn_detail` ADD CONSTRAINT `store_grn_detail_grn_id_store_grn_id_fk` FOREIGN KEY (`grn_id`) REFERENCES `store_grn`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `store_return_detail` ADD CONSTRAINT `store_return_detail_return_id_store_returns_id_fk` FOREIGN KEY (`return_id`) REFERENCES `store_returns`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ticket_comments` ADD CONSTRAINT `ticket_comments_ticket_id_tickets_id_fk` FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ticket_comments` ADD CONSTRAINT `ticket_comments_author_user_id_users_id_fk` FOREIGN KEY (`author_user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;;

ALTER TABLE `ticket_history` ADD CONSTRAINT `ticket_history_ticket_id_tickets_id_fk` FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON DELETE cascade ON UPDATE no action;;

ALTER TABLE `ticket_history` ADD CONSTRAINT `ticket_history_actor_user_id_users_id_fk` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;;

ALTER TABLE `tickets` ADD CONSTRAINT `tickets_assignee_user_id_users_id_fk` FOREIGN KEY (`assignee_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;;

ALTER TABLE `tickets` ADD CONSTRAINT `tickets_reporter_user_id_users_id_fk` FOREIGN KEY (`reporter_user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;;

CREATE INDEX `ix_contracts_type` ON `contracts` (`type`);;

CREATE INDEX `ix_daily_prod_date` ON `daily_production` (`production_date`);;

CREATE INDEX `ix_daily_prod_loom` ON `daily_production` (`loom_no`);;

CREATE INDEX `ix_eod_img_date` ON `end_of_day_images` (`img_date`);;

CREATE INDEX `ix_ext_gs_party` ON `ext_godown_stock` (`purchase_party`);;

CREATE INDEX `ix_ext_gs_date` ON `ext_godown_stock` (`v_date`);;

CREATE INDEX `ix_ext_gsc_stock` ON `ext_godown_stock_count` (`stock_id`);;

CREATE INDEX `ix_ext_gsl_stock` ON `ext_godown_stock_line` (`stock_id`);;

CREATE INDEX `ix_ext_gcc_party` ON `ext_grey_conv_contract` (`party`);;

CREATE INDEX `ix_ext_gcc_status` ON `ext_grey_conv_contract` (`status`);;

CREATE INDEX `ix_ext_gcw_contract` ON `ext_grey_conv_warp` (`contract_id`);;

CREATE INDEX `ix_ext_gcwft_contract` ON `ext_grey_conv_weft` (`contract_id`);;

CREATE INDEX `ix_ext_gpc_party` ON `ext_grey_pur_contract` (`party`);;

CREATE INDEX `ix_ext_gpc_status` ON `ext_grey_pur_contract` (`status`);;

CREATE INDEX `ix_ext_gpcd_contract` ON `ext_grey_pur_contract_delivery` (`contract_id`);;

CREATE INDEX `ix_ext_gsc_party` ON `ext_grey_sal_contract` (`party`);;

CREATE INDEX `ix_ext_gsc_status` ON `ext_grey_sal_contract` (`status`);;

CREATE INDEX `ix_ext_gscd_contract` ON `ext_grey_sal_contract_delivery` (`contract_id`);;

CREATE INDEX `ix_ext_gscw_contract` ON `ext_grey_sal_contract_warp` (`contract_id`);;

CREATE INDEX `ix_ext_gscf_contract` ON `ext_grey_sal_contract_weft` (`contract_id`);;

CREATE INDEX `ix_ext_gt_date` ON `ext_grey_transfer` (`v_date`);;

CREATE INDEX `ix_ext_gt_from` ON `ext_grey_transfer` (`party_from`);;

CREATE INDEX `ix_ext_gt_to` ON `ext_grey_transfer` (`party_to`);;

CREATE INDEX `ix_ext_kp_party` ON `ext_kachi_parchi` (`purchase_party`);;

CREATE INDEX `ix_ext_kp_date` ON `ext_kachi_parchi` (`v_date`);;

CREATE INDEX `ix_ext_kpc_parchi` ON `ext_kachi_parchi_count` (`parchi_id`);;

CREATE INDEX `ix_ext_kpl_parchi` ON `ext_kachi_parchi_line` (`parchi_id`);;

CREATE INDEX `ix_ext_pp_party` ON `ext_packi_parchi` (`purchase_party`);;

CREATE INDEX `ix_ext_pp_date` ON `ext_packi_parchi` (`v_date`);;

CREATE INDEX `ix_ext_pp_kpno` ON `ext_packi_parchi` (`kp_no`);;

CREATE INDEX `ix_ext_ppb_parchi` ON `ext_packi_parchi_bag` (`parchi_id`);;

CREATE INDEX `ix_ext_ppc_parchi` ON `ext_packi_parchi_count` (`parchi_id`);;

CREATE INDEX `ix_ext_ypc_party` ON `ext_yarn_pur_contract` (`party_code`);;

CREATE INDEX `ix_ext_ypc_status` ON `ext_yarn_pur_contract` (`status`);;

CREATE INDEX `ix_ext_ypcd_contract` ON `ext_yarn_pur_contract_delivery` (`contract_id`);;

CREATE INDEX `ix_ext_ypv_party` ON `ext_yarn_pur_voucher` (`party`);;

CREATE INDEX `ix_ext_ypv_date` ON `ext_yarn_pur_voucher` (`v_date`);;

CREATE INDEX `ix_ext_ypvl_voucher` ON `ext_yarn_pur_voucher_line` (`voucher_id`);;

CREATE INDEX `ix_ext_ysc_party` ON `ext_yarn_sal_contract` (`party_code`);;

CREATE INDEX `ix_ext_ysc_status` ON `ext_yarn_sal_contract` (`status`);;

CREATE INDEX `ix_ext_yscd_contract` ON `ext_yarn_sal_contract_delivery` (`contract_id`);;

CREATE INDEX `ix_ext_ysv_party` ON `ext_yarn_sal_voucher` (`party`);;

CREATE INDEX `ix_ext_ysv_date` ON `ext_yarn_sal_voucher` (`v_date`);;

CREATE INDEX `ix_ext_ysvl_voucher` ON `ext_yarn_sal_voucher_line` (`voucher_id`);;

CREATE INDEX `ix_int_bcew_party` ON `int_beam_contract_ext_ws` (`party`);;

CREATE INDEX `ix_int_bcew_status` ON `int_beam_contract_ext_ws` (`status`);;

CREATE INDEX `ix_int_bcewd_contract` ON `int_beam_contract_ext_ws_detail` (`contract_id`);;

CREATE INDEX `ix_int_dp_date` ON `int_daily_production` (`v_date`);;

CREATE INDEX `ix_int_dp_shed` ON `int_daily_production` (`shed_no`);;

CREATE INDEX `ix_int_dpd_production` ON `int_daily_production_detail` (`production_id`);;

CREATE INDEX `ix_int_dps_production` ON `int_daily_production_set` (`production_id`);;

CREATE INDEX `ix_int_ebi_date` ON `int_empty_beam_issue` (`v_date`);;

CREATE INDEX `ix_int_ebi_party` ON `int_empty_beam_issue` (`szg_wrp_party`);;

CREATE INDEX `ix_int_ebil_issue` ON `int_empty_beam_issue_line` (`issue_id`);;

CREATE INDEX `ix_int_ebr_date` ON `int_empty_beam_return` (`v_date`);;

CREATE INDEX `ix_int_ebr_party` ON `int_empty_beam_return` (`szg_wrp_party`);;

CREATE INDEX `ix_int_ebrl_return` ON `int_empty_beam_return_line` (`return_id`);;

CREATE INDEX `ix_int_gcc_party` ON `int_grey_conversion_contract` (`party`);;

CREATE INDEX `ix_int_gcc_status` ON `int_grey_conversion_contract` (`status`);;

CREATE INDEX `ix_int_gcw_contract` ON `int_grey_conversion_warp` (`contract_id`);;

CREATE INDEX `ix_int_gcwft_contract` ON `int_grey_conversion_weft` (`contract_id`);;

CREATE INDEX `ix_int_gd_date` ON `int_grey_despatch` (`v_date`);;

CREATE INDEX `ix_int_gd_party` ON `int_grey_despatch` (`party`);;

CREATE INDEX `ix_int_gdd_date` ON `int_grey_despatch_dami` (`v_date`);;

CREATE INDEX `ix_int_gdd_original` ON `int_grey_despatch_dami` (`original_despatch_id`);;

CREATE INDEX `ix_int_gddl_dami` ON `int_grey_despatch_dami_line` (`dami_id`);;

CREATE INDEX `ix_int_gdl_despatch` ON `int_grey_despatch_line` (`despatch_id`);;

CREATE INDEX `ix_int_gduc_despatch` ON `int_grey_despatch_update_count` (`despatch_id`);;

CREATE INDEX `ix_int_kc_party` ON `int_knotting_contract` (`party`);;

CREATE INDEX `ix_int_kc_status` ON `int_knotting_contract` (`status`);;

CREATE INDEX `ix_int_ks_date` ON `int_knotting_sarning` (`v_date`);;

CREATE INDEX `ix_int_ks_party` ON `int_knotting_sarning` (`party`);;

CREATE INDEX `ix_int_ksl_knotting` ON `int_knotting_sarning_line` (`knotting_id`);;

CREATE INDEX `ix_int_wbr_date` ON `int_warped_beam_receiving` (`v_date`);;

CREATE INDEX `ix_int_wbr_party` ON `int_warped_beam_receiving` (`beam_receiving_from`);;

CREATE INDEX `ix_int_wbrl_receiving` ON `int_warped_beam_receiving_line` (`receiving_id`);;

CREATE INDEX `ix_int_ypc_party` ON `int_yarn_purchase_contract` (`party_code`);;

CREATE INDEX `ix_int_ypc_status` ON `int_yarn_purchase_contract` (`status`);;

CREATE INDEX `ix_int_ypcd_contract` ON `int_yarn_purchase_contract_delivery` (`contract_id`);;

CREATE INDEX `ix_int_yr_party` ON `int_yarn_receipt` (`party`);;

CREATE INDEX `ix_int_yr_date` ON `int_yarn_receipt` (`v_date`);;

CREATE INDEX `ix_int_yrl_receipt` ON `int_yarn_receipt_line` (`receipt_id`);;

CREATE INDEX `ix_int_yt_date` ON `int_yarn_transfer` (`v_date`);;

CREATE INDEX `ix_int_yt_from` ON `int_yarn_transfer` (`transfer_from_party`);;

CREATE INDEX `ix_int_yt_to` ON `int_yarn_transfer` (`transfer_to_party`);;

CREATE INDEX `ix_int_ytl_transfer` ON `int_yarn_transfer_line` (`transfer_id`);;

CREATE INDEX `ix_inv_opening_item_type` ON `inventory_opening` (`item_type`);;

CREATE INDEX `ix_inv_opening_fy_code` ON `inventory_opening` (`fy_code`);;

CREATE INDEX `ix_inv_opening_entry_date` ON `inventory_opening` (`entry_date`);;

CREATE INDEX `ix_quick_contract_status` ON `quick_contracts` (`status`);;

CREATE INDEX `ix_quick_contract_created` ON `quick_contracts` (`created_at`);;

CREATE INDEX `ix_store_adj_detail_adj` ON `store_adjustment_detail` (`adj_id`);;

CREATE INDEX `ix_store_adj_detail_part` ON `store_adjustment_detail` (`part_code`);;

CREATE INDEX `ix_store_demand_detail_demand` ON `store_demand_detail` (`demand_id`);;

CREATE INDEX `ix_store_demand_detail_part` ON `store_demand_detail` (`part_code`);;

CREATE INDEX `ix_store_grn_detail_grn` ON `store_grn_detail` (`grn_id`);;

CREATE INDEX `ix_store_grn_detail_part` ON `store_grn_detail` (`part_code`);;

CREATE INDEX `ix_store_return_detail_return` ON `store_return_detail` (`return_id`);;

CREATE INDEX `ix_store_return_detail_part` ON `store_return_detail` (`part_code`);;

CREATE INDEX `ix_ticket_comments_ticket` ON `ticket_comments` (`ticket_id`);;

CREATE INDEX `ix_ticket_history_ticket` ON `ticket_history` (`ticket_id`);;

CREATE INDEX `ix_tickets_status` ON `tickets` (`status`);;

CREATE INDEX `ix_tickets_assignee` ON `tickets` (`assignee_user_id`);;

CREATE INDEX `ix_tickets_reporter` ON `tickets` (`reporter_user_id`);;

CREATE INDEX `ix_tickets_loom` ON `tickets` (`loom_no`);;

CREATE INDEX `ix_tickets_type` ON `tickets` (`type`);;

CREATE INDEX `ix_tickets_priority` ON `tickets` (`priority`);;

CREATE INDEX `ix_trans_detail_acc` ON `trans_detail` (`acc_code`);;

-- Reference Master Data
INSERT INTO `fiscal_years` (`code`, `description`, `start_date`, `end_date`, `status`) VALUES ('2019', 'July 2019 - June 2020', '2019-07-01', '2020-06-30', 'C');
INSERT INTO `fiscal_years` (`code`, `description`, `start_date`, `end_date`, `status`) VALUES ('2020', 'July 2020 - June 2021', '2020-07-01', '2021-06-30', 'C');
INSERT INTO `fiscal_years` (`code`, `description`, `start_date`, `end_date`, `status`) VALUES ('2021', 'July 2021 - June 2022', '2021-07-01', '2022-06-30', 'C');
INSERT INTO `fiscal_years` (`code`, `description`, `start_date`, `end_date`, `status`) VALUES ('2022', 'July 2022 - June 2023', '2022-07-01', '2023-06-30', 'A');

INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1', '1', '0', 1, 'ASSETS', 'AST', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.01', '1', '0', 2, 'CURRENT ASSETS', 'CA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.01.01', '1', '0', 3, 'CASH IN HAND', 'CASH', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.01.02', '1', '0', 3, 'STOCK IN TRADE', 'STOCK', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.01.03', '1', '0', 3, 'ADVANCE & DEPOSITS', 'ADV', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.01.04', '1', '0', 3, 'PREPAID EXPENSES', 'PREP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.02', '1', '0', 2, 'FIXED ASSETS', 'FA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.02.01', '1', '0', 3, 'LAND & BUILDING', 'LAND', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.02.02', '1', '0', 3, 'PLANT & MACHINERY', 'PLANT', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.02.03', '1', '0', 3, 'VEHICLES', 'VEH', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.02.04', '1', '0', 3, 'FURNITURE & FIXTURES', 'FURN', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.02.05', '1', '0', 3, 'ELECTRICAL EQUIPMENT', 'ELEC', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.03', '1', '0', 2, 'BANK ACCOUNTS', 'BANK', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.03.01', '1', '0', 3, 'HABIB BANK LTD', 'HBL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.03.02', '1', '0', 3, 'MCB BANK LTD', 'MCB', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.03.03', '1', '0', 3, 'ALLIED BANK LTD', 'ABL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.03.04', '1', '0', 3, 'MEEZAN BANK LTD', 'MBL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.04', '1', '0', 2, 'YARN STOCK', 'Y-STK', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.04.01', '1', '0', 3, 'YARN IN GODOWN', 'Y-GOD', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.04.02', '1', '0', 3, 'YARN IN TRANSIT', 'Y-TRN', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.04.03', '1', '0', 3, 'YARN WITH WEAVER', 'Y-WVR', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.05', '1', '0', 2, 'GREY STOCK', 'G-STK', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.05.01', '1', '0', 3, 'GREY IN FOLDING', 'G-FLD', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('1.05.02', '1', '0', 3, 'GREY IN GODOWN', 'G-GOD', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3', '3', '0', 1, 'CAPITAL AND LIABILITIES', 'C&L', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.01', '3', '0', 2, 'CAPITAL', 'CAP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.01.01', '3', '0', 3, 'PARTNERS CAPITAL', 'CAP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.02', '3', '0', 2, 'LONG TERM LIABILITIES', 'LTL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.02.01', '3', '0', 3, 'BANK LOAN - HBL', 'HBL-L', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.03', '3', '0', 2, 'CURRENT LIABILITIES', 'CL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.03.01', '3', '0', 3, 'ACCOUNTS PAYABLE', 'AP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.03.02', '3', '0', 3, 'SALARIES PAYABLE', 'SAL-P', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.03.03', '3', '0', 3, 'EOBI PAYABLE', 'EOBI', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.03.04', '3', '0', 3, 'WITHHOLDING TAX', 'WHT', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.04', '3', '0', 2, 'CREDITORS', 'CRED', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.04.01', '3', '0', 3, 'YARN SUPPLIERS', 'Y-SUP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.04.01.0001', '3', '0', 4, 'AL-HAMD YARN TRADERS', 'ALHAM', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.04.01.0002', '3', '0', 4, 'CRESCENT TEXTILE MILLS', 'CRESC', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.04.01.0003', '3', '0', 4, 'DIAMOND FIBRE LTD', 'DIAMD', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.04.01.0004', '3', '0', 4, 'FAZAL COTTON MILLS', 'FAZAL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.04.01.0005', '3', '0', 4, 'GOHAR TEXTILES', 'GOHAR', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.05', '3', '0', 2, 'DEBTORS', 'DEB', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.05.01', '3', '0', 3, 'GREY CLOTH BUYERS', 'G-BUY', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.05.01.0001', '3', '0', 4, 'NISHAT CHUNIAN LTD', 'NISHT', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.05.01.0002', '3', '0', 4, 'SAPPHIRE TEXTILE MILLS', 'SAPHR', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.05.01.0003', '3', '0', 4, 'MASOOD TEXTILE MILLS', 'MASOD', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.05.01.0004', '3', '0', 4, 'GUL AHMED TEXTILE MILLS', 'GULAH', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('3.05.01.0005', '3', '0', 4, 'KOHINOOR TEXTILE MILLS', 'KOHNR', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5', '5', '0', 1, 'REVENUE', 'REV', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5.01', '5', '0', 2, 'SALES REVENUE', 'SALE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5.01.01', '5', '0', 3, 'GREY CLOTH SALES', 'GC-SAL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5.01.02', '5', '0', 3, 'YARN SALES', 'YN-SAL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5.02', '5', '0', 2, 'OTHER INCOME', 'OTH', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5.02.01', '5', '0', 3, 'BANK PROFIT', 'BK-PRF', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5.02.02', '5', '0', 3, 'SCRAP SALES', 'SCRAP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('5.02.03', '5', '0', 3, 'COMMISSION EARNED', 'COMM', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7', '7', '0', 1, 'EXPENSES', 'EXP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01', '7', '0', 2, 'MANUFACTURING EXPENSES', 'MFG', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.01', '7', '0', 3, 'RAW MATERIAL - YARN', 'YARN', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.02', '7', '0', 3, 'WAGES & LABOUR', 'WAGES', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.03', '7', '0', 3, 'POWER & FUEL', 'POWER', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.04', '7', '0', 3, 'STORE & SPARES', 'STORE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.05', '7', '0', 3, 'SIZING MATERIAL', 'SIZE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.06', '7', '0', 3, 'DEPRECIATION - PLANT', 'DEP-P', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.07', '7', '0', 3, 'WARPING CHARGES', 'WARP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.01.08', '7', '0', 3, 'KNOTTING CHARGES', 'KNOT', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02', '7', '0', 2, 'ADMINISTRATIVE EXPENSES', 'ADM', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02.01', '7', '0', 3, 'OFFICE SALARIES', 'O-SAL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02.02', '7', '0', 3, 'RENT & RATES', 'RENT', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02.03', '7', '0', 3, 'UTILITIES', 'UTIL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02.04', '7', '0', 3, 'TELEPHONE & INTERNET', 'TEL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02.05', '7', '0', 3, 'TRAVELLING', 'TRVL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02.06', '7', '0', 3, 'PRINTING & STATIONERY', 'PRNT', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.02.07', '7', '0', 3, 'REPAIR & MAINTENANCE', 'RPR', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.03', '7', '0', 2, 'SELLING EXPENSES', 'SEL', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.03.01', '7', '0', 3, 'FREIGHT & CARRIAGE', 'FRT', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.03.02', '7', '0', 3, 'BROKERAGE & COMMISSION', 'BRK', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.04', '7', '0', 2, 'FINANCIAL CHARGES', 'FIN', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.04.01', '7', '0', 3, 'BANK CHARGES', 'B-CHG', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');
INSERT INTO `chart_of_accounts` (`code`, `code_head`, `code_auto`, `level`, `description`, `desc_short`, `address`, `city`, `phone`, `mobile`, `fax`, `email`, `gst_no`, `ntn`, `nic`, `credit_limit`, `remarks`, `contact_person_1`, `contact_desig_1`, `contact_no_1`, `contact_person_2`, `contact_desig_2`, `contact_no_2`, `contact_person_3`, `contact_desig_3`, `contact_no_3`, `bs_code`, `pl_code`, `status`) VALUES ('7.04.02', '7', '0', 3, 'MARKUP ON LOAN', 'MKUP', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'R');

INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('AAP', 'AUTO POSTING', 24);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('BP', 'BANK PAYMENT', 22);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('BR', 'BANK RECEIPT', 3);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('BRV', 'BROKER VOUCHER', 38);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('CP', 'CASH PAYMENT', 21);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('CR', 'CASH RECEIPT', 2);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('EXT', 'EXTERNAL VOUCHER', 40);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('GDP', 'GREY DESPATCH', 37);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('GPP', 'GREY PURCHASE', 35);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('GPV', 'GREY SALES', 36);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('INT', 'INTEREST VOUCHER', 39);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('JV', 'JOURNAL VOUCHER', 1);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('KB', 'KNOTTING BILL', 41);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('OPN', 'OPENING BALANCE', 0);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('PC', 'PETTY CASH PAYMENT', 5);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('PR', 'PETTY CASH RECEIPT', 7);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('PV', 'PURCHASE VOUCHER', 44);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('PVY', 'PURCHASE VOUCHER YARN', 42);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('SAL', 'STORE SALES', 28);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('SP', 'STORE PURCHASE', 6);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('SR', 'STORE ISSUE RETURN', 27);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('SV', 'STORE ISSUE', 26);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('TI', 'TRANSFER IN', 4);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('TO', 'TRANSFER OUT', 23);
INSERT INTO `voucher_types` (`vtype`, `description`, `sort_order`) VALUES ('YSV', 'YARN SALE VOUCHER', 43);

INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('ADJUSTMENT_LOSS', '7.05.01.01.0033', 'Shrinkage / Adjustment Loss', 'ADJ', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('ADVANCE_CLEARING', '7.05.10.0001', 'Advance Clearing', NULL, '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('DEFAULT_DEBTOR', '1.01.25.01.0001', 'Default Debtor Fallback', NULL, '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('FURTHER_ADJ', '5.01.01.01.0003', 'Further Adj / Withholding', NULL, '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('FURTHER_TAX', '5.01.01.01.0002', 'Further Tax', NULL, '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('GREY_COMMISSION_INCOME', '5.01.01.01.0006', 'Grey Commission Income', 'GPV', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('GREY_SALE_INCOME', '5.01.01.01.0001', 'Grey Sale / Conversion Income', 'GDP', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('GST_OUTPUT', '5.01.01.05.0005', 'GST Output (Sales Tax)', NULL, '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('KNOTTING_EXP', '7.01.06.01.0001', 'Knotting Expense', 'KB', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('MAROORI_EXP', '7.01.06.01.0003', 'Maroori Expense', 'KB', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('PARTS_CONSUMPTION', '7.01.07.01.0006', 'Parts Consumption Expense', 'SV', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('PARTS_STOCK', '1.01.25.16.0001', 'Parts Stock (Asset)', NULL, '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('PARTS_STOCK_EXP', '7.05.01.01.0053', 'Parts Stock / Consumption', 'PV', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('SARNING_EXP', '7.01.06.01.0002', 'Sarning Expense', 'KB', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('WARPING_SIZING_EXP', '7.05.01.01.0047', 'Warping / Sizing Expense', 'EXT', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('YARN_PURCHASE_STOCK', '7.05.01.01.0020', 'Yarn Purchase / Stock', 'YPV', '2026-09-18 15:31:34');
INSERT INTO `posting_accounts` (`key`, `acc_code`, `label`, `vtype`, `updated_at`) VALUES ('YARN_SALE_INCOME', '5.01.01.01.0005', 'Yarn Sale Income', 'YSV', '2026-09-18 15:31:34');

INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (1, 'HEAD OFFICE', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (2, 'WEAVING SHED-A', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (3, 'WEAVING SHED-B', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (4, 'WARPING DEPARTMENT', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (5, 'SIZING DEPARTMENT', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (6, 'FOLDING & INSPECTION', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (7, 'YARN GODOWN', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (8, 'GREY GODOWN', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (9, 'STORE / SPARE PARTS', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (10, 'KNOTTING SECTION', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (11, 'DRAWING SECTION', 1, NULL);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (12, 'ELECTRICAL WORKSHOP', 2, 9);
INSERT INTO `cost_centers` (`code`, `description`, `level`, `parent_code`) VALUES (13, 'MECHANICAL WORKSHOP', 2, 9);

INSERT INTO `cities` (`id`, `name`) VALUES (1, 'FSD');
INSERT INTO `cities` (`id`, `name`) VALUES (6, 'GUJ');
INSERT INTO `cities` (`id`, `name`) VALUES (10, 'HYD');
INSERT INTO `cities` (`id`, `name`) VALUES (4, 'ISB');
INSERT INTO `cities` (`id`, `name`) VALUES (2, 'KHI');
INSERT INTO `cities` (`id`, `name`) VALUES (3, 'LHR');
INSERT INTO `cities` (`id`, `name`) VALUES (5, 'MUL');
INSERT INTO `cities` (`id`, `name`) VALUES (9, 'PSH');
INSERT INTO `cities` (`id`, `name`) VALUES (8, 'RWP');
INSERT INTO `cities` (`id`, `name`) VALUES (7, 'SIL');

INSERT INTO `company_units` (`code`, `srno`, `description`) VALUES ('GDN', 1, 'YARN GODAM GHAR');
INSERT INTO `company_units` (`code`, `srno`, `description`) VALUES ('SZG', 2, 'OTHER PARTY');
INSERT INTO `company_units` (`code`, `srno`, `description`) VALUES ('WRP', 4, 'WARPING UNIT');
INSERT INTO `company_units` (`code`, `srno`, `description`) VALUES ('WVG', 3, 'WEAVING SHED');

INSERT INTO `beam_statuses` (`id`, `status`) VALUES (3, 'F-ROLL');
INSERT INTO `beam_statuses` (`id`, `status`) VALUES (5, 'L-ROLL');
INSERT INTO `beam_statuses` (`id`, `status`) VALUES (4, 'R-CUT');
INSERT INTO `beam_statuses` (`id`, `status`) VALUES (2, 'RE-KNOT');
INSERT INTO `beam_statuses` (`id`, `status`) VALUES (1, 'RUNNING');

INSERT INTO `yarn_blends` (`id`, `description`) VALUES (24, '100CD:20AVT');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (10, 'AVT 40:40:20');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (23, 'AVT 45.45.10');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (8, 'AVT 65;35');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (9, 'AVT 80:20');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (1, 'COTTON 100%');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (20, 'PA 70;30');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (2, 'PC 70;30');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (6, 'PP 100%');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (16, 'PUNCH 100:100');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (14, 'PUNCH 100/40');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (18, 'PUNCH 28:78%');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (19, 'PUNCH 30.70');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (12, 'PUNCH 50,40');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (17, 'PUNCH 57:42%');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (13, 'PUNCH 70.30');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (11, 'PUNCH 75,40');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (15, 'PUNCH 75,75');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (21, 'PV 22:78');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (3, 'PV 65;35');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (4, 'PV 80;20');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (5, 'PV 90;10');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (22, 'PVT');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (7, 'VISCOSE 100%');
INSERT INTO `yarn_blends` (`id`, `description`) VALUES (25, 'YODIA');

INSERT INTO `yarn_brands` (`id`, `name`) VALUES (1, 'A.TAX');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (2, 'AA');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (3, 'AFZAL');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (4, 'AJ');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (5, 'AL-FALAH');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (6, 'ASHIANA');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (7, 'BEST');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (8, 'C-20');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (9, 'CANDAL');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (10, 'CH-TALAB');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (11, 'CHINA');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (12, 'COLONY');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (13, 'COMBINE');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (14, 'DHABI');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (15, 'DIAMOND');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (16, 'DOUBLING');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (17, 'GETRON');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (18, 'GREENLINE');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (19, 'GUJJAR KHAN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (20, 'HANNAN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (21, 'HAR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (22, 'JAMORKAR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (23, 'KC-TAX');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (24, 'KINO HUSSAIN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (25, 'KOHAT');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (26, 'KOHINOOR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (27, 'LUCKY STAR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (28, 'MAKKAH');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (29, 'MALIK USMAN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (30, 'MARATHON');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (31, 'MOAZZAM');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (32, 'MOONSTAR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (33, 'MUNEEB');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (34, 'NAVEENA');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (35, 'NEW CITY');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (36, 'NOOR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (37, 'OK');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (38, 'OLYMPIC');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (39, 'PAKISTAN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (40, 'PIONEER');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (41, 'PREMIUM');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (42, 'QAMAR SHAH');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (43, 'QUEEN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (44, 'RANA');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (45, 'RASHID');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (46, 'ROYAL');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (47, 'SAFA');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (48, 'SHAHEEN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (49, 'SULTAN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (50, 'SUPER STAR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (51, 'TAHIR');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (52, 'UNITED');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (53, 'VICTORY');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (54, 'ZAMAN');
INSERT INTO `yarn_brands` (`id`, `name`) VALUES (55, 'ZAMZAM');

INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (1, 1, 'COTTON', 'Cotton Staple Fiber', '1.5', NULL);
INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (2, 2, 'POLYES', 'Polyester Staple Fiber', '1.2D', NULL);
INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (3, 3, 'VISCOS', 'Viscose Rayon Fiber', '1.5D', NULL);
INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (4, 4, 'POLYES', 'Polyester Filament', '75D', NULL);
INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (5, 5, 'POLYES', 'Polyester Filament', '150D', NULL);
INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (6, 6, 'COTTON', 'Cotton Combed Fiber', '1.5', NULL);
INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (7, 7, 'NYLON', 'Nylon 6 Filament', '70D', NULL);
INSERT INTO `yarn_fibers` (`id`, `code`, `type`, `description`, `denier`, `length`) VALUES (8, 8, 'POLYES', 'Polyester Textured', '100D', NULL);

INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (1, 'ADM', 'Administration (Finance)', '2022-06-30', NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (2, 'WVG', 'Weaving Operations', '2022-06-30', NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (3, 'WRP', 'Warping Department', '2022-06-30', NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (4, 'STR', 'Store / Spare Parts', '2022-06-30', NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (5, 'EPH', 'Establishment Payroll', NULL, NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (6, 'DBL', 'Doubling', NULL, NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (7, 'BLD', 'Bleach / Dye', NULL, NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (8, 'RWD', 'Reward / Bonus', NULL, NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (9, 'FPS', 'Finished Product Store', NULL, NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (10, 'DYG', 'Dyeing', NULL, NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (11, 'DBF', 'Doubling (Finished)', NULL, NULL);
INSERT INTO `system_locking` (`id`, `module`, `description`, `lock_date`, `locked_by`) VALUES (12, 'PRL', 'Payroll', NULL, NULL);

-- Default Admin Account (admin / admin123)
INSERT INTO `users` (`id`, `login`, `password`, `full_name`, `role_name`, `status`) VALUES (1, 'admin', '$2b$10$wuGkXfjM2SKxtdF6.KVAOeAqX5YL9TXNJr/SNuVzidxCLh4d.YM7m', 'System Administrator', 'ADMIN', 'A');

-- Default Company Profile
INSERT INTO `company_profile` (`id`, `name`, `current_fy`, `fy_start`, `fy_end`) VALUES (1, 'Weaving Mills', '2025-2026', '2025-07-01', '2026-06-30');

SET FOREIGN_KEY_CHECKS = 1;

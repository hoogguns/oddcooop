export interface DeviceCatalogItem {
  id: string;
  model: string;
  brand: string;
  series: string;
  release_year: number;
  category: 'smartphone' | 'tablet';
  base_value?: number;
  createdAt?: string;
  updatedAt?: string;
}

export const DEVICE_CATALOG_SEED_DATA: DeviceCatalogItem[] = [
  // ==========================================
  // APPLE SMARTPHONES (2021 - 2025/2026/2027 iPhone 17)
  // ==========================================
  // 2021
  { id: 'apple_iphone_13_mini', model: 'iPhone 13 mini', brand: 'Apple', series: 'iPhone 13', release_year: 2021, category: 'smartphone', base_value: 220 },
  { id: 'apple_iphone_13', model: 'iPhone 13', brand: 'Apple', series: 'iPhone 13', release_year: 2021, category: 'smartphone', base_value: 280 },
  { id: 'apple_iphone_13_pro', model: 'iPhone 13 Pro', brand: 'Apple', series: 'iPhone 13', release_year: 2021, category: 'smartphone', base_value: 360 },
  { id: 'apple_iphone_13_pro_max', model: 'iPhone 13 Pro Max', brand: 'Apple', series: 'iPhone 13', release_year: 2021, category: 'smartphone', base_value: 420 },

  // 2022
  { id: 'apple_iphone_se_3', model: 'iPhone SE (3rd Gen)', brand: 'Apple', series: 'iPhone SE', release_year: 2022, category: 'smartphone', base_value: 150 },
  { id: 'apple_iphone_14', model: 'iPhone 14', brand: 'Apple', series: 'iPhone 14', release_year: 2022, category: 'smartphone', base_value: 340 },
  { id: 'apple_iphone_14_plus', model: 'iPhone 14 Plus', brand: 'Apple', series: 'iPhone 14', release_year: 2022, category: 'smartphone', base_value: 380 },
  { id: 'apple_iphone_14_pro', model: 'iPhone 14 Pro', brand: 'Apple', series: 'iPhone 14', release_year: 2022, category: 'smartphone', base_value: 460 },
  { id: 'apple_iphone_14_pro_max', model: 'iPhone 14 Pro Max', brand: 'Apple', series: 'iPhone 14', release_year: 2022, category: 'smartphone', base_value: 520 },

  // 2023
  { id: 'apple_iphone_15', model: 'iPhone 15', brand: 'Apple', series: 'iPhone 15', release_year: 2023, category: 'smartphone', base_value: 450 },
  { id: 'apple_iphone_15_plus', model: 'iPhone 15 Plus', brand: 'Apple', series: 'iPhone 15', release_year: 2023, category: 'smartphone', base_value: 500 },
  { id: 'apple_iphone_15_pro', model: 'iPhone 15 Pro', brand: 'Apple', series: 'iPhone 15', release_year: 2023, category: 'smartphone', base_value: 580 },
  { id: 'apple_iphone_15_pro_max', model: 'iPhone 15 Pro Max', brand: 'Apple', series: 'iPhone 15', release_year: 2023, category: 'smartphone', base_value: 680 },

  // 2024
  { id: 'apple_iphone_16', model: 'iPhone 16', brand: 'Apple', series: 'iPhone 16', release_year: 2024, category: 'smartphone', base_value: 580 },
  { id: 'apple_iphone_16_plus', model: 'iPhone 16 Plus', brand: 'Apple', series: 'iPhone 16', release_year: 2024, category: 'smartphone', base_value: 640 },
  { id: 'apple_iphone_16_pro', model: 'iPhone 16 Pro', brand: 'Apple', series: 'iPhone 16', release_year: 2024, category: 'smartphone', base_value: 750 },
  { id: 'apple_iphone_16_pro_max', model: 'iPhone 16 Pro Max', brand: 'Apple', series: 'iPhone 16', release_year: 2024, category: 'smartphone', base_value: 860 },

  // 2025 (iPhone 17 Series & SE 4)
  { id: 'apple_iphone_se_4', model: 'iPhone SE (4th Gen)', brand: 'Apple', series: 'iPhone SE', release_year: 2025, category: 'smartphone', base_value: 320 },
  { id: 'apple_iphone_17', model: 'iPhone 17', brand: 'Apple', series: 'iPhone 17', release_year: 2025, category: 'smartphone', base_value: 720 },
  { id: 'apple_iphone_17_air', model: 'iPhone 17 Air', brand: 'Apple', series: 'iPhone 17', release_year: 2025, category: 'smartphone', base_value: 800 },
  { id: 'apple_iphone_17_pro', model: 'iPhone 17 Pro', brand: 'Apple', series: 'iPhone 17', release_year: 2025, category: 'smartphone', base_value: 920 },
  { id: 'apple_iphone_17_pro_max', model: 'iPhone 17 Pro Max', brand: 'Apple', series: 'iPhone 17', release_year: 2025, category: 'smartphone', base_value: 1050 },

  // ==========================================
  // APPLE TABLETS (2021 - 2025)
  // ==========================================
  { id: 'apple_ipad_9th_gen', model: 'iPad 9th Gen (10.2")', brand: 'Apple', series: 'iPad', release_year: 2021, category: 'tablet', base_value: 140 },
  { id: 'apple_ipad_mini_6', model: 'iPad mini 6th Gen', brand: 'Apple', series: 'iPad mini', release_year: 2021, category: 'tablet', base_value: 230 },
  { id: 'apple_ipad_pro_11_m1', model: 'iPad Pro 11" 3rd Gen (M1)', brand: 'Apple', series: 'iPad Pro', release_year: 2021, category: 'tablet', base_value: 380 },
  { id: 'apple_ipad_pro_129_m1', model: 'iPad Pro 12.9" 5th Gen (M1)', brand: 'Apple', series: 'iPad Pro', release_year: 2021, category: 'tablet', base_value: 460 },

  { id: 'apple_ipad_air_5_m1', model: 'iPad Air 5th Gen (M1)', brand: 'Apple', series: 'iPad Air', release_year: 2022, category: 'tablet', base_value: 310 },
  { id: 'apple_ipad_10th_gen', model: 'iPad 10th Gen (10.9")', brand: 'Apple', series: 'iPad', release_year: 2022, category: 'tablet', base_value: 210 },
  { id: 'apple_ipad_pro_11_m2', model: 'iPad Pro 11" 4th Gen (M2)', brand: 'Apple', series: 'iPad Pro', release_year: 2022, category: 'tablet', base_value: 480 },
  { id: 'apple_ipad_pro_129_m2', model: 'iPad Pro 12.9" 6th Gen (M2)', brand: 'Apple', series: 'iPad Pro', release_year: 2022, category: 'tablet', base_value: 590 },

  { id: 'apple_ipad_air_11_m2', model: 'iPad Air 11" M2', brand: 'Apple', series: 'iPad Air', release_year: 2024, category: 'tablet', base_value: 420 },
  { id: 'apple_ipad_air_13_m2', model: 'iPad Air 13" M2', brand: 'Apple', series: 'iPad Air', release_year: 2024, category: 'tablet', base_value: 520 },
  { id: 'apple_ipad_pro_11_m4', model: 'iPad Pro 11" M4', brand: 'Apple', series: 'iPad Pro', release_year: 2024, category: 'tablet', base_value: 720 },
  { id: 'apple_ipad_pro_13_m4', model: 'iPad Pro 13" M4', brand: 'Apple', series: 'iPad Pro', release_year: 2024, category: 'tablet', base_value: 880 },
  { id: 'apple_ipad_mini_7', model: 'iPad mini 7th Gen (A17 Pro)', brand: 'Apple', series: 'iPad mini', release_year: 2024, category: 'tablet', base_value: 340 },

  // ==========================================
  // SAMSUNG SMARTPHONES (2021 - 2027 Galaxy S27)
  // ==========================================
  // 2021
  { id: 'samsung_galaxy_s21', model: 'Galaxy S21 5G', brand: 'Samsung', series: 'Galaxy S21', release_year: 2021, category: 'smartphone', base_value: 160 },
  { id: 'samsung_galaxy_s21_plus', model: 'Galaxy S21+ 5G', brand: 'Samsung', series: 'Galaxy S21', release_year: 2021, category: 'smartphone', base_value: 190 },
  { id: 'samsung_galaxy_s21_ultra', model: 'Galaxy S21 Ultra 5G', brand: 'Samsung', series: 'Galaxy S21', release_year: 2021, category: 'smartphone', base_value: 260 },
  { id: 'samsung_galaxy_z_fold_3', model: 'Galaxy Z Fold 3 5G', brand: 'Samsung', series: 'Galaxy Z Fold', release_year: 2021, category: 'smartphone', base_value: 280 },
  { id: 'samsung_galaxy_z_flip_3', model: 'Galaxy Z Flip 3 5G', brand: 'Samsung', series: 'Galaxy Z Flip', release_year: 2021, category: 'smartphone', base_value: 180 },

  // 2022
  { id: 'samsung_galaxy_s21_fe', model: 'Galaxy S21 FE 5G', brand: 'Samsung', series: 'Galaxy S21', release_year: 2022, category: 'smartphone', base_value: 170 },
  { id: 'samsung_galaxy_s22', model: 'Galaxy S22 5G', brand: 'Samsung', series: 'Galaxy S22', release_year: 2022, category: 'smartphone', base_value: 220 },
  { id: 'samsung_galaxy_s22_plus', model: 'Galaxy S22+ 5G', brand: 'Samsung', series: 'Galaxy S22', release_year: 2022, category: 'smartphone', base_value: 260 },
  { id: 'samsung_galaxy_s22_ultra', model: 'Galaxy S22 Ultra 5G', brand: 'Samsung', series: 'Galaxy S22', release_year: 2022, category: 'smartphone', base_value: 360 },
  { id: 'samsung_galaxy_z_fold_4', model: 'Galaxy Z Fold 4', brand: 'Samsung', series: 'Galaxy Z Fold', release_year: 2022, category: 'smartphone', base_value: 390 },
  { id: 'samsung_galaxy_z_flip_4', model: 'Galaxy Z Flip 4', brand: 'Samsung', series: 'Galaxy Z Flip', release_year: 2022, category: 'smartphone', base_value: 240 },

  // 2023
  { id: 'samsung_galaxy_s23', model: 'Galaxy S23', brand: 'Samsung', series: 'Galaxy S23', release_year: 2023, category: 'smartphone', base_value: 320 },
  { id: 'samsung_galaxy_s23_plus', model: 'Galaxy S23+', brand: 'Samsung', series: 'Galaxy S23', release_year: 2023, category: 'smartphone', base_value: 380 },
  { id: 'samsung_galaxy_s23_ultra', model: 'Galaxy S23 Ultra', brand: 'Samsung', series: 'Galaxy S23', release_year: 2023, category: 'smartphone', base_value: 510 },
  { id: 'samsung_galaxy_s23_fe', model: 'Galaxy S23 FE', brand: 'Samsung', series: 'Galaxy S23', release_year: 2023, category: 'smartphone', base_value: 260 },
  { id: 'samsung_galaxy_z_fold_5', model: 'Galaxy Z Fold 5', brand: 'Samsung', series: 'Galaxy Z Fold', release_year: 2023, category: 'smartphone', base_value: 550 },
  { id: 'samsung_galaxy_z_flip_5', model: 'Galaxy Z Flip 5', brand: 'Samsung', series: 'Galaxy Z Flip', release_year: 2023, category: 'smartphone', base_value: 340 },

  // 2024
  { id: 'samsung_galaxy_s24', model: 'Galaxy S24', brand: 'Samsung', series: 'Galaxy S24', release_year: 2024, category: 'smartphone', base_value: 460 },
  { id: 'samsung_galaxy_s24_plus', model: 'Galaxy S24+', brand: 'Samsung', series: 'Galaxy S24', release_year: 2024, category: 'smartphone', base_value: 540 },
  { id: 'samsung_galaxy_s24_ultra', model: 'Galaxy S24 Ultra', brand: 'Samsung', series: 'Galaxy S24', release_year: 2024, category: 'smartphone', base_value: 720 },
  { id: 'samsung_galaxy_s24_fe', model: 'Galaxy S24 FE', brand: 'Samsung', series: 'Galaxy S24', release_year: 2024, category: 'smartphone', base_value: 380 },
  { id: 'samsung_galaxy_z_fold_6', model: 'Galaxy Z Fold 6', brand: 'Samsung', series: 'Galaxy Z Fold', release_year: 2024, category: 'smartphone', base_value: 780 },
  { id: 'samsung_galaxy_z_flip_6', model: 'Galaxy Z Flip 6', brand: 'Samsung', series: 'Galaxy Z Flip', release_year: 2024, category: 'smartphone', base_value: 490 },

  // 2025
  { id: 'samsung_galaxy_s25', model: 'Galaxy S25', brand: 'Samsung', series: 'Galaxy S25', release_year: 2025, category: 'smartphone', base_value: 580 },
  { id: 'samsung_galaxy_s25_plus', model: 'Galaxy S25+', brand: 'Samsung', series: 'Galaxy S25', release_year: 2025, category: 'smartphone', base_value: 680 },
  { id: 'samsung_galaxy_s25_ultra', model: 'Galaxy S25 Ultra', brand: 'Samsung', series: 'Galaxy S25', release_year: 2025, category: 'smartphone', base_value: 880 },
  { id: 'samsung_galaxy_z_fold_7', model: 'Galaxy Z Fold 7', brand: 'Samsung', series: 'Galaxy Z Fold', release_year: 2025, category: 'smartphone', base_value: 940 },
  { id: 'samsung_galaxy_z_flip_7', model: 'Galaxy Z Flip 7', brand: 'Samsung', series: 'Galaxy Z Flip', release_year: 2025, category: 'smartphone', base_value: 620 },

  // 2026
  { id: 'samsung_galaxy_s26', model: 'Galaxy S26', brand: 'Samsung', series: 'Galaxy S26', release_year: 2026, category: 'smartphone', base_value: 690 },
  { id: 'samsung_galaxy_s26_plus', model: 'Galaxy S26+', brand: 'Samsung', series: 'Galaxy S26', release_year: 2026, category: 'smartphone', base_value: 810 },
  { id: 'samsung_galaxy_s26_ultra', model: 'Galaxy S26 Ultra', brand: 'Samsung', series: 'Galaxy S26', release_year: 2026, category: 'smartphone', base_value: 1020 },
  { id: 'samsung_galaxy_z_fold_8', model: 'Galaxy Z Fold 8', brand: 'Samsung', series: 'Galaxy Z Fold', release_year: 2026, category: 'smartphone', base_value: 1080 },
  { id: 'samsung_galaxy_z_flip_8', model: 'Galaxy Z Flip 8', brand: 'Samsung', series: 'Galaxy Z Flip', release_year: 2026, category: 'smartphone', base_value: 720 },

  // 2027 (Galaxy S27 Series & Fold 9)
  { id: 'samsung_galaxy_s27', model: 'Galaxy S27', brand: 'Samsung', series: 'Galaxy S27', release_year: 2027, category: 'smartphone', base_value: 790 },
  { id: 'samsung_galaxy_s27_plus', model: 'Galaxy S27+', brand: 'Samsung', series: 'Galaxy S27', release_year: 2027, category: 'smartphone', base_value: 920 },
  { id: 'samsung_galaxy_s27_ultra', model: 'Galaxy S27 Ultra', brand: 'Samsung', series: 'Galaxy S27', release_year: 2027, category: 'smartphone', base_value: 1180 },
  { id: 'samsung_galaxy_z_fold_9', model: 'Galaxy Z Fold 9', brand: 'Samsung', series: 'Galaxy Z Fold', release_year: 2027, category: 'smartphone', base_value: 1220 },
  { id: 'samsung_galaxy_z_flip_9', model: 'Galaxy Z Flip 9', brand: 'Samsung', series: 'Galaxy Z Flip', release_year: 2027, category: 'smartphone', base_value: 810 },

  // ==========================================
  // SAMSUNG TABLETS (2021 - 2025)
  // ==========================================
  { id: 'samsung_galaxy_tab_s7_fe', model: 'Galaxy Tab S7 FE', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2021, category: 'tablet', base_value: 160 },
  { id: 'samsung_galaxy_tab_s8', model: 'Galaxy Tab S8', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2022, category: 'tablet', base_value: 280 },
  { id: 'samsung_galaxy_tab_s8_plus', model: 'Galaxy Tab S8+', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2022, category: 'tablet', base_value: 360 },
  { id: 'samsung_galaxy_tab_s8_ultra', model: 'Galaxy Tab S8 Ultra', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2022, category: 'tablet', base_value: 480 },
  { id: 'samsung_galaxy_tab_s9', model: 'Galaxy Tab S9', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2023, category: 'tablet', base_value: 410 },
  { id: 'samsung_galaxy_tab_s9_plus', model: 'Galaxy Tab S9+', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2023, category: 'tablet', base_value: 520 },
  { id: 'samsung_galaxy_tab_s9_ultra', model: 'Galaxy Tab S9 Ultra', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2023, category: 'tablet', base_value: 680 },
  { id: 'samsung_galaxy_tab_s10_plus', model: 'Galaxy Tab S10+', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2024, category: 'tablet', base_value: 640 },
  { id: 'samsung_galaxy_tab_s10_ultra', model: 'Galaxy Tab S10 Ultra', brand: 'Samsung', series: 'Galaxy Tab S', release_year: 2024, category: 'tablet', base_value: 820 },

  // ==========================================
  // GOOGLE PIXEL SMARTPHONES & TABLETS (2021 - 2025)
  // ==========================================
  { id: 'google_pixel_6', model: 'Pixel 6', brand: 'Google', series: 'Pixel 6', release_year: 2021, category: 'smartphone', base_value: 140 },
  { id: 'google_pixel_6_pro', model: 'Pixel 6 Pro', brand: 'Google', series: 'Pixel 6', release_year: 2021, category: 'smartphone', base_value: 180 },
  { id: 'google_pixel_6a', model: 'Pixel 6a', brand: 'Google', series: 'Pixel 6', release_year: 2022, category: 'smartphone', base_value: 130 },
  { id: 'google_pixel_7', model: 'Pixel 7', brand: 'Google', series: 'Pixel 7', release_year: 2022, category: 'smartphone', base_value: 220 },
  { id: 'google_pixel_7_pro', model: 'Pixel 7 Pro', brand: 'Google', series: 'Pixel 7', release_year: 2022, category: 'smartphone', base_value: 290 },
  { id: 'google_pixel_7a', model: 'Pixel 7a', brand: 'Google', series: 'Pixel 7', release_year: 2023, category: 'smartphone', base_value: 190 },
  { id: 'google_pixel_fold', model: 'Pixel Fold', brand: 'Google', series: 'Pixel Fold', release_year: 2023, category: 'smartphone', base_value: 460 },
  { id: 'google_pixel_tablet', model: 'Pixel Tablet', brand: 'Google', series: 'Pixel Tablet', release_year: 2023, category: 'tablet', base_value: 210 },
  { id: 'google_pixel_8', model: 'Pixel 8', brand: 'Google', series: 'Pixel 8', release_year: 2023, category: 'smartphone', base_value: 320 },
  { id: 'google_pixel_8_pro', model: 'Pixel 8 Pro', brand: 'Google', series: 'Pixel 8', release_year: 2023, category: 'smartphone', base_value: 430 },
  { id: 'google_pixel_8a', model: 'Pixel 8a', brand: 'Google', series: 'Pixel 8', release_year: 2024, category: 'smartphone', base_value: 280 },
  { id: 'google_pixel_9', model: 'Pixel 9', brand: 'Google', series: 'Pixel 9', release_year: 2024, category: 'smartphone', base_value: 480 },
  { id: 'google_pixel_9_pro', model: 'Pixel 9 Pro', brand: 'Google', series: 'Pixel 9', release_year: 2024, category: 'smartphone', base_value: 620 },
  { id: 'google_pixel_9_pro_xl', model: 'Pixel 9 Pro XL', brand: 'Google', series: 'Pixel 9', release_year: 2024, category: 'smartphone', base_value: 690 },
  { id: 'google_pixel_9_pro_fold', model: 'Pixel 9 Pro Fold', brand: 'Google', series: 'Pixel 9', release_year: 2024, category: 'smartphone', base_value: 890 },
  { id: 'google_pixel_10', model: 'Pixel 10', brand: 'Google', series: 'Pixel 10', release_year: 2025, category: 'smartphone', base_value: 590 },
  { id: 'google_pixel_10_pro', model: 'Pixel 10 Pro', brand: 'Google', series: 'Pixel 10', release_year: 2025, category: 'smartphone', base_value: 740 },
  { id: 'google_pixel_10_pro_xl', model: 'Pixel 10 Pro XL', brand: 'Google', series: 'Pixel 10', release_year: 2025, category: 'smartphone', base_value: 820 },
  { id: 'google_pixel_10_pro_fold', model: 'Pixel 10 Pro Fold', brand: 'Google', series: 'Pixel 10', release_year: 2025, category: 'smartphone', base_value: 990 },

  // ==========================================
  // ONEPLUS SMARTPHONES & TABLETS (2021 - 2025)
  // ==========================================
  { id: 'oneplus_9', model: 'OnePlus 9', brand: 'OnePlus', series: 'OnePlus 9', release_year: 2021, category: 'smartphone', base_value: 150 },
  { id: 'oneplus_9_pro', model: 'OnePlus 9 Pro', brand: 'OnePlus', series: 'OnePlus 9', release_year: 2021, category: 'smartphone', base_value: 190 },
  { id: 'oneplus_10_pro', model: 'OnePlus 10 Pro', brand: 'OnePlus', series: 'OnePlus 10', release_year: 2022, category: 'smartphone', base_value: 250 },
  { id: 'oneplus_11', model: 'OnePlus 11', brand: 'OnePlus', series: 'OnePlus 11', release_year: 2023, category: 'smartphone', base_value: 340 },
  { id: 'oneplus_pad', model: 'OnePlus Pad', brand: 'OnePlus', series: 'OnePlus Pad', release_year: 2023, category: 'tablet', base_value: 230 },
  { id: 'oneplus_open', model: 'OnePlus Open Fold', brand: 'OnePlus', series: 'OnePlus Open', release_year: 2023, category: 'smartphone', base_value: 620 },
  { id: 'oneplus_12', model: 'OnePlus 12', brand: 'OnePlus', series: 'OnePlus 12', release_year: 2024, category: 'smartphone', base_value: 490 },
  { id: 'oneplus_12r', model: 'OnePlus 12R', brand: 'OnePlus', series: 'OnePlus 12', release_year: 2024, category: 'smartphone', base_value: 320 },
  { id: 'oneplus_pad_2', model: 'OnePlus Pad 2', brand: 'OnePlus', series: 'OnePlus Pad', release_year: 2024, category: 'tablet', base_value: 310 }
];

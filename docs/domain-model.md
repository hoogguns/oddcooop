# Domain Model Specification: OddCoop Omega

## Core Entities & Relationships

### 1. Partner / Tenant (`Partner`)
Represents an onboarded retail buyback shop, repair business, or recommerce website.
- `id`: Unique identifier (e.g. `coop_saltlake`)
- `code`: URL slug / tenant code
- `company` / `name`: Legal or storefront name
- `email` / `phone`: Store contact information
- `plan`: SaaS subscription tier (`Starter` | `Growth` | `Network` | `Pro` | `Enterprise`)
- `standing`: Account status (`good` | `probation` | `suspended` | `pending_approval`)
- `territory_zips`: List of zip codes covered by this store's corridor
- `center_lat` / `center_lng` / `radius_miles`: Geographic hub center and 70-mile coverage zone
- `custom_domain` / `subdomain`: White-label storefront URL configuration

### 2. Driver / Courier (`Driver`)
Represents an on-site field technician or courier.
- `id`: Unique identifier
- `partner_id`: Home store partner ID
- `name` / `email` / `phone`: Courier identity
- `vehicle`: Vehicle description
- `zones`: Array of covered zip codes
- `trained`: Boolean indicator for doorstep IMEI inspection qualification
- `status`: `'active' | 'busy' | 'offline'`

### 3. Order (`Order`)
Represents a doorstep or mail-in buyback order.
- `id`: Order ID (`ODD-XXXX`)
- `partner_id`: Store that acquired or originated the order
- `pickup_partner_id`: Store performing the local doorstep pickup
- `seller_name` / `seller_email` / `seller_phone` / `pickup_address` / `pickup_zip`: Seller details
- `device_brand` / `device_model` / `device_storage` / `device_condition`: Device specifications
- `seller_offer_standard` / `seller_offer_sameday`: Dual-offer pricing options
- `status`: `'draft' | 'submitted' | 'assigned' | 'en_route' | 'arrived' | 'verified' | 'paid' | 'disputed'`
- `imei`: Device IMEI recorded during doorstep inspection

### 4. Custody Inventory Item (`CustodyInventoryItem`)
Tracks device ownership and physical vault custody between partner stores.
- `id`: Unique vault inventory ID
- `holding_coop_id`: Store currently holding device in physical vault
- `owner_coop_id`: Store that purchased and legally owns the device
- `status`: `'in_vault' | 'ship_requested' | 'transferred' | 'sold'`

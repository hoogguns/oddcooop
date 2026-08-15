# API Contracts: OddCoop Omega

## Endpoints

### Public Endpoints

#### `POST /api/quotes`
Generates dual device quotes (Standard Mail-In vs Same-Day Doorstep).
- **Request Body**:
  ```json
  {
    "brand": "Apple",
    "model": "iPhone 15 Pro",
    "storage": "256GB",
    "condition": "good",
    "zip_code": "84101"
  }
  ```
- **Response**:
  ```json
  {
    "brand": "Apple",
    "model": "iPhone 15 Pro",
    "storage": "256GB",
    "condition": "good",
    "offer_standard": 680,
    "offer_sameday": 680,
    "pickup_available": true,
    "pickup_coop_id": "coop_saltlake",
    "pickup_coop_name": "Greater Salt Lake Co-Op",
    "pickup_fee": 0
  }
  ```

#### `POST /api/leads`
Submits pilot enrollment lead or custom corridor inquiry.
- **Request Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@repairshop.com",
    "phone": "(801) 555-0199",
    "company": "Apex Device Repair",
    "market": "Wasatch Front Corridor",
    "message": "Interested in pilot program."
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Lead submitted successfully."
  }
  ```

#### `POST /api/orders`
Creates a buyback order request.
- **Request Body**:
  ```json
  {
    "seller_name": "John Smith",
    "seller_email": "john@example.com",
    "seller_phone": "(801) 555-0123",
    "pickup_address": "123 Main St, Salt Lake City, UT",
    "pickup_zip": "84101",
    "device_brand": "Apple",
    "device_model": "iPhone 15 Pro",
    "device_storage": "256GB",
    "device_condition": "good",
    "seller_chose_sameday": true,
    "partner_id": "coop_saltlake"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "order": {
      "id": "ODD-7412",
      "status": "submitted",
      "seller_offer_sameday": 680
    }
  }
  ```

### Authenticated Endpoints

#### `GET /api/partners/me`
Fetches authenticated partner store profile and settings.

#### `PATCH /api/partners/me`
Updates partner settings (brand color, phone, territory zips).

#### `GET /api/orders`
Lists orders assigned to or originating from the partner store.

#### `PATCH /api/orders/:id/status`
Updates order status (e.g., dispatch driver, complete doorstep inspection, issue payout).
- Requires authentication and partner store scope match.

#### `GET /api/custody/inventory`
Lists devices held in or owned by the partner store's custody vault.

The Finance Module calculates and manages the financial details of each booking, including booking revenue, discounts, fees, expenses, company share, and the final amount owed to the yacht owner. 

1- Get/admin/financial-rules/

This endpoint is used to fetch all current financial rules used by the finance calculation system.

These rules can include values such as:

Default discount percentage  
Processing fee percentage  
Staff cost  
Marina charge  
Kokomo revenue share  
Owner revenue share

Curls 

curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/financial-rules/' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MjA0MTksImlhdCI6MTc4NDkxODYxOX0.3P9xT0Yd\_NmvzvK6LYavKIw71f0tVzNxKDFPcVyLheY

' response   
{  
  "rules": \[  
    {  
      "id": "e2d076cf-a30b-46fb-814a-b138ee3bd5de",  
      "rule\_key": "discount.default\_percentage",  
      "rule\_value": "10",  
      "rule\_type": "percentage",  
      "is\_active": 1,  
      "created\_at": "2026-07-18T12:39:57",  
      "updated\_at": "2026-07-18T12:39:57"  
    },  
    {  
      "id": "b1a6a2cc-9c8e-42d8-a292-548f2b1c1d82",  
      "rule\_key": "marina.commons\_charge",  
      "rule\_value": "100",  
      "rule\_type": "fixed",  
      "is\_active": 1,  
      "created\_at": "2026-07-18T12:39:59",  
      "updated\_at": "2026-07-18T12:39:59"  
    },  
    {  
      "id": "15f75b4e-4708-48e2-ace9-33e9c3c5a18b",  
      "rule\_key": "processing\_fee.percentage",  
      "rule\_value": "5",  
      "rule\_type": "percentage",  
      "is\_active": 1,  
      "created\_at": "2026-07-18T12:39:58",  
      "updated\_at": "2026-07-18T12:39:58"  
    },  
    {  
      "id": "be68017f-cf62-4ad3-84e6-d09e8f111da1",  
      "rule\_key": "revenue\_share.kokomo\_percentage",  
      "rule\_value": "20",  
      "rule\_type": "percentage",  
      "is\_active": 1,  
      "created\_at": "2026-07-18T12:40:00",  
      "updated\_at": "2026-07-18T12:40:00"  
    },  
    {  
      "id": "1a12cf6d-5ca4-4785-bf38-f78ae094e027",  
      "rule\_key": "staff.default\_amount",  
      "rule\_value": "500",  
      "rule\_type": "fixed",  
      "is\_active": 1,  
      "created\_at": "2026-07-18T12:39:59",  
      "updated\_at": "2026-07-18T12:39:59"  
    }  
  \],  
  "fuel\_settings": {  
    "id": "605ca900-eeb5-4d30-ae47-8728c6009049",  
    "price\_per\_gallon": 12,  
    "unit": "gallon",  
    "is\_active": 1,  
    "updated\_at": "2026-07-18T12:41:53"  
  }  
} 

2\. PUT /admin/financial-rules/rules

This endpoint is used to update the current finance rules used by the booking finance calculation.

An admin can change values such as:

* Default discount percentage  
* Processing fee percentage  
* Staff cost  
* Marina charge  
* Kokomo revenue share

After the rule is updated, future finance calculations will use the new value.

curls   
curl \-X 'PUT' \\  
  'http://127.0.0.1:8000/admin/financial-rules/rules' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MjA0MTksImlhdCI6MTc4NDkxODYxOX0.3P9xT0Yd\_NmvzvK6LYavKIw71f0tVzNxKDFPcVyLheY' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '{  
  "rule\_key": "discount.default\_percentage",  
  "rule\_value": "2",  
  "rule\_type": "percentage",  
  "is\_active": true  
}'

Response   
{  
  "status": "success",  
  "rule\_id": "e2d076cf-a30b-46fb-814a-b138ee3bd5de",  
  "rule\_key": "discount.default\_percentage"  
} 

3  
POST /admin/financial-rules/rules

### **Purpose**

This endpoint is used to create a new financial rule in the system.

Use this when the admin needs to add a rule that does not already exist.

Curls 

curl \-X 'POST' \\  
  'http://127.0.0.1:8000/admin/financial-rules/rules' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MjA0MTksImlhdCI6MTc4NDkxODYxOX0.3P9xT0Yd\_NmvzvK6LYavKIw71f0tVzNxKDFPcVyLheY' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '\[  
  {  
    "rule\_key": "discount.default\_percentage",  
    "rule\_value": "10",  
    "rule\_type": "percentage",  
    "is\_active": true  
  },  
  {  
    "rule\_key": "processing\_fee.percentage",  
    "rule\_value": "7",  
    "rule\_type": "percentage",  
    "is\_active": true  
  },  
  {  
    "rule\_key": "staff.default\_amount",  
    "rule\_value": "200",  
    "rule\_type": "fixed",  
    "is\_active": true  
  },  
  {  
    "rule\_key": "marina.commons\_charge",  
    "rule\_value": "150",  
    "rule\_type": "fixed",  
    "is\_active": true  
  }  
\]' 

Response 

{  
  "status": "success",  
  "created": \[  
    {  
      "rule\_key": "owner.default\_percentage",  
      "rule\_value": "80",  
      "rule\_type": "percentage",  
      "is\_active": true  
    },  
    {  
      "rule\_key": "incidentals.default\_amount",  
      "rule\_value": "50",  
      "rule\_type": "fixed",  
      "is\_active": true  
    },  
    {  
      "rule\_key": "fuel.minimum\_charge",  
      "rule\_value": "25",  
      "rule\_type": "fixed",  
      "is\_active": true  
    },  
    {  
      "rule\_key": "addon.default\_markup\_percentage",  
      "rule\_value": "10",  
      "rule\_type": "percentage",  
      "is\_active": true  
    }  
  \],  
  "errors": \[\]  
}

And also if the rules value are already exists it will throw a error this endpoint is only to post rules ones , if admin has to change any value he will use put endpoint 

Error look like   
{  
  "status": "partial\_success",  
  "created": \[\],  
  "errors": \[  
    {  
      "rule\_key": "discount.default\_percentage",  
      "status\_code": 409,  
      "detail": "A financial rule already exists for rule\_key 'discount.default\_percentage'. Use PUT /rules to update it."  
    },  
    {  
      "rule\_key": "processing\_fee.percentage",  
      "status\_code": 409,  
      "detail": "A financial rule already exists for rule\_key 'processing\_fee.percentage'. Use PUT /rules to update it."  
    },  
    {  
      "rule\_key": "staff.default\_amount",  
      "status\_code": 409,  
      "detail": "A financial rule already exists for rule\_key 'staff.default\_amount'. Use PUT /rules to update it."  
    },  
    {  
      "rule\_key": "marina.commons\_charge",  
      "status\_code": 409,  
      "detail": "A financial rule already exists for rule\_key 'marina.commons\_charge'. Use PUT /rules to update it."  
    }  
  \]  
} 

4-GET /admin/financial-rules/fuel-settings

This endpoint is used to get the current fuel settings used by the finance calculation.

It can return details such as:

* Current fuel price per gallon  
* Fuel unit  
* Id  
* Whether the setting is active  
* Updated\_at

Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/financial-rules/fuel-settings' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MjA0MTksImlhdCI6MTc4NDkxODYxOX0.3P9xT0Yd\_NmvzvK6LYavKIw71f0tVzNxKDFPcVyLheY

response'   
{  
  "fuel\_settings": {  
    "id": "605ca900-eeb5-4d30-ae47-8728c6009049",  
    "price\_per\_gallon": 12,  
    "unit": "gallon",  
    "is\_active": 1,  
    "updated\_at": "2026-07-18T12:41:53"  
  }  
} 

5-PUT /admin/financial-rules/fuel-settings

### **Purpose**

This endpoint updates the active fuel price and fuel unit used by the finance calculation

Curls 

curl \-X 'PUT' \\

  'http://127.0.0.1:8000/admin/financial-rules/fuel-settings' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MjA0MTksImlhdCI6MTc4NDkxODYxOX0.3P9xT0Yd\_NmvzvK6LYavKIw71f0tVzNxKDFPcVyLheY' \\

  \-H 'Content-Type: application/json' \\

  \-d '{

  "price\_per\_gallon": 15,

  "unit": "gallon"

}' 

Response

{

  "status": "success",

  "fuel\_settings\_id": "605ca900-eeb5-4d30-ae47-8728c6009049"

} 

6- POST /admin/financial-rules/fuel-settings

This endpoint creates a new fuel setting record.

Use it when you want to add a new fuel price instead of updating an existing record.

Curls 

curl \-X 'POST' \\

  'http://127.0.0.1:8000/admin/financial-rules/fuel-settings' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MjA0MTksImlhdCI6MTc4NDkxODYxOX0.3P9xT0Yd\_NmvzvK6LYavKIw71f0tVzNxKDFPcVyLheY' \\

  \-H 'Content-Type: application/json' \\

  \-d '{

  "price\_per\_gallon": 20,

  "unit": "gallon"

}' 

Response 

{

  "status": "success",

  "message": "Fuel setting created successfully",

  "fuel\_setting": {

    "price\_per\_gallon": "20",

    "unit": "gallon",

    "is\_active": true

  }

}

And this endpoint is just for once to provide the fuel per gallons else to change value use put otherwise it will throw eroor like

{

  "detail": "Fuel settings already exist. Use PUT /fuel-settings to update them."

} 


7- Get/finance/fuel/history 

### **Purpose**

This endpoint returns previous fuel price records.

It helps the admin check:

* Old fuel prices  
* Current and previous units  
* Who changed each price  
* When each history record was created

Curls 

curl \-X 'GET' \\

  'http://127.0.0.1:8000/admin/finance/fuel/history' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MzI5MjQsImlhdCI6MTc4NDkzMTEyNH0.acDQmrCZvTl1e2LAdlRKD\_EaCxBths1aj71puCfU5I8' 

Response 

{

  "history": \[

    {

      "id": "ddd629fe-f18f-4c92-a414-142f297bfb07",

      "price\_per\_gallon": 15,

      "unit": "gallon",

      "effective\_date": "2026-07-24T19:10:43",

      "changed\_by": "admin",

      "created\_at": "2026-07-24T19:10:43"

    },

    {

      "id": "e3eb6336-4ec6-4a92-b680-f26508c0a8b6",

      "price\_per\_gallon": 12,

      "unit": "gallon",

      "effective\_date": "2026-07-18T12:41:53",

      "changed\_by": "admin",

      "created\_at": "2026-07-18T12:41:53"

    }

  \]

} 

8- get/admin/finance/tour-pricing 

This endpoint returns the tour pricing configuration used by the finance engine. 

Curls 

curl \-X 'GET' \\

  'http://127.0.0.1:8000/admin/finance/tour-pricing' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5ODY0MzUsImlhdCI6MTc4NDk4NDYzNX0.TdvduOrkuu\_kL7oAwU-k3xb\_mAPqN1V9vs0HOAvaCx8' 

Response 

{

  "tour\_pricing": \[

    {

      "id": "91e8c888-f694-11f0-baf6-02bd5776e1ab",

      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",

      "yacht\_name": "Andiamo",

      "tour\_type\_id": "406ae048-2674-11f0-a559-02c9ed925fd3",

      "tour\_type\_name": "Half Day Afternoon Tour",

      "kyc\_points": 399,

      "dollar\_per\_point": "10.00",

      "kc\_price": "3990.00"

    },

    {

      "id": "91e8c33f-f694-11f0-baf6-02bd5776e1ab",

      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",

      "yacht\_name": "Andiamo",

      "tour\_type\_id": "406a8d36-2674-11f0-a559-02c9ed925fd3",

      "tour\_type\_name": "Half Day Morning Tour",

      "kyc\_points": 399,

      "dollar\_per\_point": "10.00",

      "kc\_price": "3990.00"

    },

    {

      "id": "91e8e2eb-f694-11f0-baf6-02bd5776e1ab",

      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",

      "yacht\_name": "Andiamo",

      "tour\_type\_id": "406ae2d0-2674-11f0-a559-02c9ed925fd3",

      "tour\_type\_name": "Sunset Tour",

      "kyc\_points": 299,

      "dollar\_per\_point": "10.00",

      "kc\_price": "2990.00"

    },

    {

      "id": "476c4b75-b64b-11f0-a4f7-02bd5776e1ab",

      "yacht\_id": "6ee25fbb-b64a-11f0-a4f7-02bd5776e1ab",

      "yacht\_name": "Boundless",

      "tour\_type\_id": "406ae048-2674-11f0-a559-02c9ed925fd3",

      "tour\_type\_name": "Half Day Afternoon Tour",

      "kyc\_points": 180,

      "dollar\_per\_point": "10.00",

      "kc\_price": "1800.00"

    }

  \]

9- PATCH /admin/finance/tour-pricing/{pricing\_id}

This endpoint updates one existing tour-pricing record.

curl \-X 'PATCH' \\

  'http://127.0.0.1:8000/admin/finance/tour-pricing/91e8c888-f694-11f0-baf6-02bd5776e1ab' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer YOUR\_ADMIN\_TOKEN' \\

  \-H 'Content-Type: application/json' \\

  \-d '{

    "kyc\_points": 425,

    "dollar\_per\_point": 10,

  }'

Response 

{

  "status": "success",

  "message": "Tour pricing updated successfully",

  "tour\_pricing": {

    "id": "91e8c888-f694-11f0-baf6-02bd5776e1ab",

    "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",

    "yacht\_name": "Andiamo",

    "tour\_type\_id": "406ae048-2674-11f0-a559-02c9ed925fd3",

    "tour\_type\_name": "Half Day Afternoon Tour",

    "kyc\_points": 425,

    "dollar\_per\_point": "10.00",

    "kc\_price": "4250.00"

  }

}

10-GET /admin/finance/bookings/{booking\_id}/override

This is a **GET endpoint**, so it only reads existing data. It does not create or update anything.

### **What it does**

It checks whether a manual finance override already exists for the given booking.

It may return values such as:

* Manual base rate  
* Discount override  
* Processing fee override  
* Staff cost override  
* Fuel cost override  
* Marina charge override

Curls 

curl \-X 'GET' \\

  'http://127.0.0.1:8000/admin/finance/bookings/276190709/override' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer YOUR\_ADMIN\_TOKEN'

Response 

{

  "booking\_id": "276190709",

  "booking\_source": "KYC",

  "overrides": \[

    {

      "id": "ded41518-1e03-42c5-9c32-87fd9cf4562e",

      "booking\_source": "KYC",

      "booking\_id": "276190709",

      "rule\_key": "processing\_fee.percentage",

      "rule\_value": "8",

      "created\_by": "admin",

      "created\_at": "2026-07-18 12:53:11",

      "updated\_at": "2026-07-18 12:53:11"

    }

  \]

} 

11-POST /admin/finance/bookings/{booking\_id}/override

This endpoint creates a manual finance override for one specific booking.

### **What it does**

It saves admin-provided finance values for that booking, such as:

* Discount percentage  
* Processing fee percentage  
* Staff cost  
* Fuel cost  
* Marina charge  
* Kokomo percentage

These values apply only to the selected booking. They do not change the global financial rules.

### **When to use it**

Use this endpoint when the automatic finance calculation for one booking needs a manual correction.

Example:

Automatic staff cost \= 500

Correct staff cost \= 450

The admin can create an override with `staff_cost: 450`.

Curls 

{

  "rule\_key": "staff.default\_amount",

  "rule\_value": 450

}

Response 

{

  "rule\_key": "discount.default\_percentage",

  "rule\_value": 5

}

12-DELETE /admin/finance/bookings/{booking\_id}/override/{rule\_key}

This endpoint removes one booking-specific override.

Example: remove the staff cost override for booking `276190709`.

Curls 

curl \-X 'DELETE' \\

  'http://127.0.0.1:8000/admin/finance/bookings/276190709/override/staff.default\_amount' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer YOUR\_ADMIN\_TOKEN'

Response 

{

  "status": "success",

  "message": "Booking finance override deleted successfully",

  "booking\_id": "276190709",

  "rule\_key": "staff.default\_amount"

}

13-POST /admin/finance/recompute-all

This endpoint recalculates finance for **all bookings of all active owners**.

### **What it does**

It:

* Finds all active owners  
* Finds bookings connected to their yachts  
* Recalculates the full finance breakdown for every booking

Curls 

curl \-X 'POST' \\

  'http://127.0.0.1:8000/admin/finance/recompute-all' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer YOUR\_ADMIN\_TOKEN'

Response 

{

  "status": "success",

  "owners\_total": 2,

  "owners\_processed": 2,

  "owners\_failed": 0,

  "bookings\_processed": 43,

  "bookings\_updated": 35,

  "bookings\_failed": 0

}

14-POST /admin/bookings/{booking\_id}/recompute-finance

This endpoint recalculates finance for **one specific booking only**.

### **What it does**

It:

* Finds the booking by `booking_id`  
* Finds its yacht  
* Finds the owner linked to that yacht for the booking date

Curls 

curl \-X 'POST' \\

  'http://127.0.0.1:8000/admin/bookings/276190709/recompute-finance' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5ODgzMTAsImlhdCI6MTc4NDk4NjUxMH0.VU1m4KSTyjhylcSdSlDKCQpq5\_qLQndabk20HPvfUgU' \\

  \-d '' 

Response’

{

  "status": "missing\_owner\_mapping",

  "booking\_id": "276190709",

  "booking\_source": "KYC",

  "yacht\_id": "932396ea-25ae-11f0-a559-02c9ed925fd3",

  "owner\_id": null,

  "updated": true,

  "total\_owed\_to\_owner": "421.6160"

} 

15-POST /admin/owners/{owner\_id}/recompute-finance

This endpoint recalculates finance for **all bookings linked to one owner**.

Curls 

curl \-X 'POST' \\

  'http://127.0.0.1:8000/admin/owners/9391085e-0a76-11f1-baf6-02bd5776e1ab/recompute-finance' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5MzY3NDMsImlhdCI6MTc4NDkzNDk0M30.xkG69WZHvA-8Jdfl4Hz45c2aYfBlWYO1I2YaVmbIITE' \\

  \-d '' 

Response 

{

  "status": "success",

  "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",

  "bookings\_processed": 33,

  "bookings\_updated": 28,

  "bookings\_unchanged": 5,

  "bookings\_failed": 0

} 

16- GET /admin/bookings/{booking\_id}/finance

This endpoint returns the **saved finance result for one booking**.

Curls 

curl \-X 'GET' \\

  'http://127.0.0.1:8000/admin/bookings/276190709/finance' \\

  \-H 'accept: application/json' \\

  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ5ODY0MzUsImlhdCI6MTc4NDk4NDYzNX0.TdvduOrkuu\_kL7oAwU-k3xb\_mAPqN1V9vs0HOAvaCx8'

Response 

{

  "booking\_id": "276190709",

  "booking\_source": "KYC",

  "yacht\_id": "932396ea-25ae-11f0-a559-02c9ed925fd3",

  "yacht\_name": "The Life",

  "owner\_id": null,

  "start\_at": "2025-04-05 12:00:00",

  "end\_at": "2024-12-16 16:00:00",

  "hours": "-2636.00",

  "base\_rate": "1060.00",

  "discount\_amount": "127.20",

  "net\_base\_rate": "932.80",

  "processing\_fee": "74.624",

  "staff\_cost": "500",

  "incidentals": "0",

  "fuel\_cost": "150.0000",

  "marina\_commons\_charge": "100",

  "other\_adjustments": "0.00",

  "kokomo\_share": "186.56",

  "owner\_gross": "358.176",

  "total\_expenses": "0",

  "owner\_net": "421.6160",

  "requires\_admin\_flag": false,

  "admin\_message": null,

  "last\_synced\_at": "2026-07-25 13:12:53",

  "ledger\_entries": \[\]

} 

 
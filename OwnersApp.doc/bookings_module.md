BOOKINGS 

1- GET/admin/bookings

After calling this endpoint it will give all the booking of the table kyc and kc which means booking\_fh and the charters

Else there are filter we can search by Filter by source, yacht, owner, date, booking status, customer, or tour type.

Curls 

curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/bookings/?page=1\&limit=50' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODM1NDk0MzAsImlhdCI6MTc4MzU0NzYzMH0.HRyofR0n2P2Ix2QOfqSnenZ3-DJB2sza0tQDpaymZ\_E' 

Response   
{  
  "total": 206,  
  "page": 1,  
  "limit": 50,  
  "filters": {  
    "source": null,  
    "yacht": null,  
    "owner": null,  
    "date\_from": null,  
    "date\_to": null,  
    "booking\_status": null,  
    "customer": null,  
    "tour\_type": null  
  },  
  "bookings": \[  
    {  
      "booking\_id": "8799920916134239027",  
      "source": "KC",  
      "yacht\_id": "93239831-25ae-11f0-a559-02c9ed925fd3",  
      "yacht\_name": "Memories Not Dreams",  
      "owner\_id": null,  
      "owner\_name": "Tara Lanelli",  
      "customer": "",  
      "tour\_type": "Full Day",  
      "date": "2026-09-30T11:00:00-0500",  
      "total": "0.00",  
      "status": "completed"  
    },  
    {  
      "booking\_id": "8799920916134239015",  
      "source": "KC",  
      "yacht\_id": "93239831-25ae-11f0-a559-02c9ed925fd3",  
      "yacht\_name": "Memories Not Dreams",  
      "owner\_id": null,  
      "owner\_name": "Tara Lanelli",  
      "customer": "",  
      "tour\_type": "Full Day",  
      "date": "2026-09-30T11:00:00-0500",  
      "total": "0.00",  
      "status": "completed"  
    },  
    {  
      "booking\_id": "87999209161342390051",  
      "source": "KC",  
      "yacht\_id": "93239831-25ae-11f0-a559-02c9ed925fd3",  
      "yacht\_name": "Memories Not Dreams",  
      "owner\_id": null,  
      "owner\_name": "Tara Lanelli",  
      "customer": "",  
      "tour\_type": "Full Day",  
      "date": "2026-09-30T11:00:00-0500",  
      "total": "0.00",  
      "status": "completed"  
    },  
  

2- Get/admin/booking/booking\_id

So this endpoint show all the particular booking raw data and also help in to see yacht owner mapping and also linked snapshot and ledger 

Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/bookings/69209161342390049' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ4NzIzMDAsImlhdCI6MTc4NDg3MDUwMH0.y6gZ7vMh4kZwRPaS3D71jqYX-pMvxLOflXDyxQB0-uo' 

Response   
{  
  "booking": {  
    "booking\_source": "KYC",  
    "source\_table": "booking\_fh",  
    "pricing\_strategy": "points\_based",  
    "raw": {  
      "id": 784,  
      "member\_id": null,  
      "member\_id\_uuid": "aaf6e334-762d-11f0-a559-02c9ed925fd3",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "dashboard\_url": "https://fareharbor.com/kokomoyachtclub/dashboard/?overlay=/contacts/8880888/bookings/d43f47a3-2376-44a9-a388-266e40a6a66e/",  
      "created\_at": "2026-04-08T12:01:05",  
      "start\_at": "2026-04-30 12:00:00",  
      "end\_at": "2026-04-30 22:00:00",  
      "vessel\_name": "KYC Andiamo",  
      "tour\_type": "Half Day",  
      "pickup\_point": null,  
      "invoice\_price\_display": "0.00",  
      "amount\_paid\_display": "0.00",  
      "receipt\_subtotal\_display": "0.00",  
      "receipt\_taxes\_display": "0.00",  
      "receipt\_total\_display": "0.00",  
      "other\_add\_ons": "No",  
      "adult\_beverages": "yes",  
      "catering\_option": "no",  
      "number\_of\_adults": 0,  
      "number\_of\_kids": 1,  
      "e\_foil\_count": 0,  
      "sea\_bob\_count": 0,  
      "jet\_ski\_count": 0,  
      "other\_cost": 0,  
      "other\_cost\_desc": "",  
      "staff\_gratuity": 0,  
      "tubing": "no",  
      "booking\_status": "completed",  
      "amount\_due": 0,  
      "booking\_fee": 0,  
      "created\_by": 0,  
      "points\_cost": 399,  
      "balance\_after\_booking": 342,  
      "discount\_percentage": null,  
      "discount\_name": null,  
      "captain\_assigned": "unassigned",  
      "fuel\_gallons": null  
    },  
    "id": 784,  
    "booking\_id": "69209161342390049",  
    "member\_id": null,  
    "member\_id\_uuid": "aaf6e334-762d-11f0-a559-02c9ed925fd3",  
    "dashboard\_url": "https://fareharbor.com/kokomoyachtclub/dashboard/?overlay=/contacts/8880888/bookings/d43f47a3-2376-44a9-a388-266e40a6a66e/",  
    "created\_at": "2026-04-08T12:01:05",  
    "start\_at": "2026-04-30 12:00:00",  
    "end\_at": "2026-04-30 22:00:00",  
    "vessel\_name": "KYC Andiamo",  
    "tour\_type": "Half Day",  
    "pickup\_point": null,  
    "invoice\_price\_display": "0.00",  
    "amount\_paid\_display": "0.00",  
    "receipt\_subtotal\_display": "0.00",  
    "receipt\_taxes\_display": "0.00",  
    "receipt\_total\_display": "0.00",  
    "other\_addons": "No",  
    "adult\_beverages": "yes",  
    "catering\_option": "no",  
    "number\_of\_adults": 0,  
    "number\_of\_kids": 1,  
    "e\_foil\_count": 0,  
    "seabob\_count": 0,  
    "jet\_ski\_count": 0,  
    "other\_cost": 0,  
    "other\_cost\_desc": "",  
    "staff\_gratuity": 0,  
    "tubing": "no",  
    "booking\_status": "completed",  
    "amount\_due": 0,  
    "booking\_fee": 0,  
    "created\_by": 0,  
    "points\_cost": 399,  
    "balance\_after\_booking": 342,  
    "discount\_percentage": null,  
    "discount\_name": null,  
    "captain\_assigned": "unassigned",  
    "fuel\_gallons": null  
  },  
  "yacht\_owner\_mapping": {  
    "matched": true,  
    "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
    "yacht\_name": "Andiamo",  
    "owner\_id": "e3963356-7a48-11f1-91af-02bd5776e1ab",  
    "owner\_name": "Test Owner"  
  },  
  "finance\_snapshot": {  
    "booking\_source": "KYC",  
    "booking\_id": "69209161342390049",  
    "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
    "yacht\_name": "Andiamo",  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "start\_at": "2026-04-30 12:00:00",  
    "end\_at": "2026-04-30 22:00:00",  
    "base\_rate": "3990.00",  
    "discount\_amount": "798.00",  
    "net\_base\_rate": "3192.00",  
    "processing\_fee": "638.40",  
    "staff\_cost": "500",  
    "incidentals": "0",  
    "fuel\_cost": "0.00",  
    "marina\_commons\_charge": "100",  
    "other\_adjustments": "0.00",  
    "kokomo\_share": "638.40",  
    "owner\_gross": "2053.60",  
    "total\_expenses": "0",  
    "total\_owed\_to\_owner": "1515.20",  
    "requires\_admin\_flag": false,  
    "admin\_message": null,  
    "last\_synced\_at": "2026-07-23 22:17:02"  
  },  
  "ledger\_entries": \[  
    {  
      "id": "786433e9-4cc5-47bf-84cd-5681d48738a6",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Total Owed To Owner delta",  
      "category": "Payout",  
      "srq\_cost": "778.05",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "778.05",  
      "expense\_date": "2026-07-18 19:11:42",  
      "created\_at": "2026-07-18 19:11:41"  
    },  
    {  
      "id": "ca9e260b-3966-4857-a460-cd00a5b3b088",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "credit",  
      "expense\_item": "Kokomo Share delta",  
      "category": "Revenue Share",  
      "srq\_cost": "79.80",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "79.80",  
      "expense\_date": "2026-07-18 19:11:41",  
      "created\_at": "2026-07-18 19:11:41"  
    },  
    {  
      "id": "e890071f-15d3-495a-9bc1-36004a693f8a",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Processing Fee delta",  
      "category": "Fee",  
      "srq\_cost": "458.85",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "458.85",  
      "expense\_date": "2026-07-18 19:11:41",  
      "created\_at": "2026-07-18 19:11:40"  
    },  
    {  
      "id": "ebf24118-ccee-4d9c-a1bd-7498b6cbbfb2",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Discount delta",  
      "category": "Adjustment",  
      "srq\_cost": "399.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "399.00",  
      "expense\_date": "2026-07-18 19:11:40",  
      "created\_at": "2026-07-18 19:11:40"  
    },  
    {  
      "id": "b3bf68d2-4959-4f42-ba86-789e7c64f68d",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "credit",  
      "expense\_item": "Total Owed To Owner delta",  
      "category": "Payout",  
      "srq\_cost": "2293.25",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "2293.25",  
      "expense\_date": "2026-07-18 19:05:27",  
      "created\_at": "2026-07-18 19:05:26"  
    },  
    {  
      "id": "22c70b33-373d-47ef-8b0b-bfccb6344493",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "credit",  
      "expense\_item": "Marina Commons Charge delta",  
      "category": "Adjustment",  
      "srq\_cost": "100.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "100.00",  
      "expense\_date": "2026-07-18 19:05:26",  
      "created\_at": "2026-07-18 19:05:26"  
    },  
    {  
      "id": "e1778558-3c18-44fc-9c5f-79345af89da9",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Kokomo Share delta",  
      "category": "Revenue Share",  
      "srq\_cost": "718.20",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "718.20",  
      "expense\_date": "2026-07-18 19:05:26",  
      "created\_at": "2026-07-18 19:05:26"  
    },  
    {  
      "id": "73c1c7e6-ba58-4f8a-8961-da72ae71bce0",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Staff delta",  
      "category": "Labor",  
      "srq\_cost": "500.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "500.00",  
      "expense\_date": "2026-07-18 19:05:25",  
      "created\_at": "2026-07-18 19:05:25"  
    },  
    {  
      "id": "bce4d636-b318-4272-b8cf-9a877076a78c",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Processing Fee delta",  
      "category": "Fee",  
      "srq\_cost": "179.55",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "179.55",  
      "expense\_date": "2026-07-18 19:05:25",  
      "created\_at": "2026-07-18 19:05:25"  
    },  
    {  
      "id": "66fd6580-5715-4133-ab0a-465f4e810b3f",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Discount delta",  
      "category": "Adjustment",  
      "srq\_cost": "399.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "399.00",  
      "expense\_date": "2026-07-18 19:05:24",  
      "created\_at": "2026-07-18 19:05:24"  
    },  
    {  
      "id": "79887a49-7fb0-44a0-8b8e-86d86de49078",  
      "booking\_id": "69209161342390049",  
      "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "credit",  
      "expense\_item": "Base Rate delta",  
      "category": "Revenue",  
      "srq\_cost": "3990.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "3990.00",  
      "expense\_date": "2026-07-18 19:05:24",  
      "created\_at": "2026-07-18 19:05:24"  
    }  
  \],  
  "review": {  
    "reviewed": false,  
    "internal\_notes": null,  
    "reviewed\_by": null,  
    "reviewed\_at": null  
  }  
} 

3- patch/admin/bookings/booking 

This endpoint is for to add a note for that booking or mark them reviewed , and also this data is storing in the booking\_admin\_reviews table 

Curls 	

curl \-X 'PATCH' \\  
  'http://127.0.0.1:8000/admin/bookings/8799920916134239027' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODM1NTE3MzQsImlhdCI6MTc4MzU0OTkzNH0.xaOb2j-lZ-eurmakMiLQt3bMqJ8mI6OSnJNxSBSyMLI' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '{  
  "reviewed": true,  
  "internal\_notes": "this is for testing"  
}' 

Response 

{  
  "id": "3d06b30f-792e-11f1-91af-02bd5776e1ab",  
  "booking\_id": "8799920916134239027",  
  "charterer\_name": "Test User",  
  "charterer\_email": "yashmehra@iusdigitalsolutions.com",  
  "dashboard\_url": "https://fareharbor.com/kokomoyachtclub/dashboard/?overlay=/contacts/8880888/bookings/d43f47a3-2376-44a9-a388-266e40a6a66e/",  
  "vessel\_id": "93239831-25ae-11f0-a559-02c9ed925fd3",  
  "vessel\_name": "Memories Not Dreams",  
  "start\_at": "2026-09-30T11:00:00-0500",  
  "end\_at": "2026-08-30T21:00:00-0500",  
  "yacht\_name": "Memories Not Dreams",  
  "tour\_type": "Full Day",  
  "pickup\_point": null,  
  "invoice\_price\_display": "0.00",  
  "amount\_paid\_display": "0.00",  
  "receipt\_subtotal\_display": "0.00",  
  "receipt\_taxes\_display": "0.00",  
  "receipt\_total\_display": "0.00",  
  "other\_add\_ons": "",  
  "adult\_beverages": "yes",  
  "catering\_option": "no",  
  "number\_of\_adults": 0,  
  "number\_of\_kids": 1,  
  "e\_foil\_count": 0,  
  "sea\_bob\_count": 0,  
  "other\_cost": 0,  
  "other\_cost\_desc": "",  
  "staff\_gratuity": 0,  
  "tubing": "no",  
  "booking\_status": "completed",  
  "amount\_due": 0,  
  "booking\_fee": 0,  
  "created\_at": "2026-07-06T11:31:32",  
  "captain\_assigned": null,  
  "booking\_source": "KC",  
  "yacht\_owner\_mapping": {  
    "matched": true,  
    "yacht\_id": "93239831-25ae-11f0-a559-02c9ed925fd3",  
    "yacht\_name": "Memories Not Dreams",  
    "owner\_id": null,  
    "owner\_name": "Tara Lanelli"  
  },  
  "reviewed": true,  
  "internal\_notes": "this is for testing",  
  "reviewed\_by": "admin",  
  "reviewed\_at": "2026-07-08 22:33:52"  
} 

   
Expense-ledger

1-get/admin/expense-ledger/entries  
 

This endpoint returns ledger entries recorded in the finance system.

It can be used to view entries such as:

* Manual expenses  
* Incidentals  
* Fuel adjustments  
* Staff-cost changes  
* Processing-fee changes  
* Revenue-share changes  
* Payout or owner-owed changes

Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/expense-ledger/entries?yacht\_id=e198c172-84e6-11f1-91af-02bd5776e1ab' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODUwOTkxODUsImlhdCI6MTc4NTA5NzM4NX0.qUrNjVMargKGWra-y0NvADaZ6u8NzF0S5Ui3K60v8OE' 

Response 

{  
  "total\_entries": 5,  
  "total\_chargeable\_cost": "100.00",  
  "entries": \[  
    {  
      "id": "4e4e52eb-96fe-4482-8358-7ebc28d16bfe",  
      "booking\_id": "879992091613423040",  
      "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Total Owed To Owner delta",  
      "category": "Payout",  
      "srq\_cost": "20.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "20.00",  
      "expense\_date": "2026-07-22 21:39:35",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-07-22 21:39:35"  
    },  
    {  
      "id": "08234006-a37c-46b9-af2b-fbadf8ec269b",  
      "booking\_id": "879992091613423040",  
      "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Incidentals delta",  
      "category": "Incidental",  
      "srq\_cost": "20.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "20.00",  
      "expense\_date": "2026-07-22 21:39:35",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-07-22 21:39:34"  
    },  
    {  
      "id": "40b21e70-9b58-42d5-aaf1-e281ae3fff87",  
      "booking\_id": "879992091613423040",  
      "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Incidentals delta",  
      "category": "Incidental",  
      "srq\_cost": "20.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "20.00",  
      "expense\_date": "2026-07-22 12:23:44",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-07-22 12:23:44"  
    },  
    {  
      "id": "78e69660-8ee6-43c9-9d4c-ff74a755d657",  
      "booking\_id": "879992091613423040",  
      "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Total Owed To Owner delta",  
      "category": "Payout",  
      "srq\_cost": "20.00",  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": "20.00",  
      "expense\_date": "2026-07-22 12:23:44",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-07-22 12:23:44"  
    },  
    {  
      "id": "f5fbcee5-7472-4f33-9c24-aed6e7eae3f5",  
      "booking\_id": "879992091613423040",  
      "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Ice",  
      "category": "Incidentals",  
      "srq\_cost": "20.00",  
      "mark\_up\_percentage": "0.00",  
      "chargeable\_cost": "20.00",  
      "expense\_date": "0000-00-00 00:00:00",  
      "source": "admin",  
      "created\_by": "admin",  
      "status": "active",  
      "created\_at": "2026-07-22 12:20:48"  
    }  
  \]  
} 

## **Create Ledger Entry**

POST /admin/expense-ledger

This endpoint creates a new manual ledger entry for a booking.

curl \-X 'POST' \\  
  'http://127.0.0.1:8000/admin/expense-ledger/entries' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODUwOTkxODUsImlhdCI6MTc4NTA5NzM4NX0.qUrNjVMargKGWra-y0NvADaZ6u8NzF0S5Ui3K60v8OE' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '{  
  "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
  "booking\_id": "879992091613423040",  
  "entry\_type": "debit",  
  "expense\_item": "food",  
  "category": "incidentals",  
  "srq\_cost": 10,  
  "mark\_up\_percentage": 0,  
  "chargeable\_cost": 10,  
  "expense\_date": "string"  
}'   
Response  
{  
  "status": "success",  
  "entry": {  
    "id": "6778333c-330e-4058-81bc-3ce5faa444dd",  
    "booking\_id": "879992091613423040",  
    "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "entry\_type": "debit",  
    "expense\_item": "food",  
    "category": "incidentals",  
    "srq\_cost": "10.00",  
    "mark\_up\_percentage": "0.00",  
    "chargeable\_cost": "10.00",  
    "expense\_date": "0000-00-00 00:00:00",  
    "source": "admin",  
    "created\_by": "admin",  
    "status": "active",  
    "created\_at": "2026-07-26 20:49:29"  
  }  
}   
PUT /admin/expense-ledger/{entry\_id}  
curl \-X 'PUT' \\  
  'http://127.0.0.1:8000/admin/expense-ledger/entries/6778333c-330e-4058-81bc-3ce5faa444dd' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODUxMDE0NTEsImlhdCI6MTc4NTA5OTY1MX0.Txp9nedqgrZfm57txUpSJb-oHkQQHhzUCQ8xxIkHDDc' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '{  
  "entry\_type": "debit",  
  "expense\_item": "food",  
  "category": "incidentals",  
  "srq\_cost": 5,  
  "mark\_up\_percentage": 0,  
  "chargeable\_cost": 5,  
  "expense\_date": "string"  
}'   
Response   
{  
  "status": "success",  
  "entry": {  
    "id": "6778333c-330e-4058-81bc-3ce5faa444dd",  
    "booking\_id": "879992091613423040",  
    "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "entry\_type": "debit",  
    "expense\_item": "food",  
    "category": "incidentals",  
    "srq\_cost": "5.00",  
    "mark\_up\_percentage": "0.00",  
    "chargeable\_cost": "5.00",  
    "expense\_date": "0000-00-00 00:00:00",  
    "source": "admin",  
    "created\_by": "admin",  
    "status": "active",  
    "created\_at": "2026-07-26 20:49:29"  
  }  
}   
PATCH /admin/expense-ledger/{entry\_id}/void

This endpoint marks a ledger entry as voided instead of permanently deleting it.

### **What it does**

status: active  
→ status: voided

The record stays in the database for history, but finance calculations should ignore it.

Curls   
curl \-X 'POST' \\  
  'http://127.0.0.1:8000/admin/expense-ledger/entries/6778333c-330e-4058-81bc-3ce5faa444dd/void' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODUxMDE0NTEsImlhdCI6MTc4NTA5OTY1MX0.Txp9nedqgrZfm57txUpSJb-oHkQQHhzUCQ8xxIkHDDc' \\  
  \-d ''   
{  
  "status": "success",  
  "entry": {  
    "id": "6778333c-330e-4058-81bc-3ce5faa444dd",  
    "booking\_id": "879992091613423040",  
    "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "entry\_type": "debit",  
    "expense\_item": "food",  
    "category": "incidentals",  
    "srq\_cost": "5.00",  
    "mark\_up\_percentage": "0.00",  
    "chargeable\_cost": "5.00",  
    "expense\_date": "0000-00-00 00:00:00",  
    "source": "admin",  
    "created\_by": "admin",  
    "status": "voided",  
    "created\_at": "2026-07-26 20:49:29"  
  }  
} 

SNAPSHOT \- (please read this para for better understanding of the  snapshot) 

A finance snapshot is the saved result of the complete finance calculation for one specific booking. It records which booking, yacht, and owner the calculation belongs to, along with values such as base rate, discount, net base rate, processing fee, staff cost, incidentals, fuel cost, marina charge, Kokomo share, owner gross, and the final amount owed to the owner. The system keeps both the previous snapshot and the current snapshot so it can compare the old calculation with the latest recalculated result. For example, if the previous fuel cost was 240 and the current fuel cost is 300, the system detects a difference of 60 and creates a ledger entry such as `Fuel delta` for 60 instead of storing the full 300 again in the ledger. The same comparison is done for fields such as base rate, discount, processing fee, staff cost, incidentals, Kokomo share, and total owed to the owner. In simple terms, the previous snapshot shows the old finance result, the current snapshot shows the latest result, and the ledger records the individual changes between them.

GET/admin/bookings/booking-id/snapshot

curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/bookings/879992091613423040/snapshot' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODUxMDE0NTEsImlhdCI6MTc4NTA5OTY1MX0.Txp9nedqgrZfm57txUpSJb-oHkQQHhzUCQ8xxIkHDDc' 

Response   
{  
  "booking\_source": "KYC",  
  "booking\_key": "805",  
  "booking\_id": "879992091613423040",  
  "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
  "yacht\_name": "Miraculous",  
  "owner\_id": null,  
  "owner\_name": null,  
  "current\_snapshot": {  
    "hours": "-734.00",  
    "end\_at": "2026-08-30 21:00:00",  
    "owner\_id": null,  
    "start\_at": "2026-09-30 11:00:00",  
    "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
    "base\_rate": "1460.00",  
    "fuel\_cost": "0.00",  
    "booking\_id": "879992091613423040",  
    "staff\_cost": "500",  
    "yacht\_name": "Miraculous",  
    "booking\_key": "805",  
    "booking\_row": {  
      "id": 805,  
      "raw": {  
        "id": 805,  
        "end\_at": "2026-08-30 21:00:00",  
        "tubing": "no",  
        "start\_at": "2026-09-30 11:00:00",  
        "yacht\_id": "f9c80a50-7f4b-11f1-91af-02bd5776e1ab",  
        "member\_id": null,  
        "tour\_type": "Sunset",  
        "amount\_due": "0.00",  
        "booking\_id": "879992091613423040",  
        "created\_at": "2026-07-17 10:40:00",  
        "created\_by": 5815,  
        "other\_cost": "0.00",  
        "booking\_fee": "0.00",  
        "points\_cost": 146,  
        "vessel\_name": "KYC Miraculous",  
        "e\_foil\_count": 0,  
        "fuel\_gallons": null,  
        "pickup\_point": null,  
        "dashboard\_url": "https://fareharbor.com/kokomoyachtclub/dashboard/?overlay=/contacts/8880888/bookings/d43f47a3-2376-44a9-a388-266e40a6a66e/",  
        "discount\_name": null,  
        "jet\_ski\_count": 0,  
        "other\_add\_ons": "No",  
        "sea\_bob\_count": 0,  
        "booking\_status": "scheduled",  
        "member\_id\_uuid": "5815fb3e-1336-4f50-a011-5a2a60149af0",  
        "number\_of\_kids": 1,  
        "staff\_gratuity": "0.00",  
        "adult\_beverages": "yes",  
        "catering\_option": "no",  
        "other\_cost\_desc": "",  
        "captain\_assigned": "unassigned",  
        "number\_of\_adults": 0,  
        "amount\_paid\_display": "0.00",  
        "discount\_percentage": null,  
        "balance\_after\_booking": 1386,  
        "invoice\_price\_display": "0.00",  
        "receipt\_taxes\_display": "0.00",  
        "receipt\_total\_display": "0.00",  
        "receipt\_subtotal\_display": "0.00"  
      },  
      "end\_at": "2026-08-30 21:00:00",  
      "tubing": "no",  
      "start\_at": "2026-09-30 11:00:00",  
      "member\_id": null,  
      "tour\_type": "Sunset",  
      "amount\_due": "0.00",  
      "booking\_id": "879992091613423040",  
      "created\_at": "2026-07-17 10:40:00",  
      "created\_by": 5815,  
      "other\_cost": "0.00",  
      "booking\_fee": "0.00",  
      "points\_cost": 146,  
      "vessel\_name": "KYC Miraculous",  
      "e\_foil\_count": 0,  
      "fuel\_gallons": null,  
      "other\_addons": "No",  
      "pickup\_point": null,  
      "seabob\_count": 0,  
      "source\_table": "booking\_fh",  
      "dashboard\_url": "https://fareharbor.com/kokomoyachtclub/dashboard/?overlay=/contacts/8880888/bookings/d43f47a3-2376-44a9-a388-266e40a6a66e/",  
      "discount\_name": null,  
      "jet\_ski\_count": 0,  
      "booking\_source": "KYC",  
      "booking\_status": "scheduled",  
      "member\_id\_uuid": "5815fb3e-1336-4f50-a011-5a2a60149af0",  
      "number\_of\_kids": 1,  
      "staff\_gratuity": "0.00",  
      "adult\_beverages": "yes",  
      "catering\_option": "no",  
      "other\_cost\_desc": "",  
      "captain\_assigned": "unassigned",  
      "number\_of\_adults": 0,  
      "pricing\_strategy": "points\_based",  
      "amount\_paid\_display": "0.00",  
      "discount\_percentage": null,  
      "balance\_after\_booking": 1386,  
      "invoice\_price\_display": "0.00",  
      "receipt\_taxes\_display": "0.00",  
      "receipt\_total\_display": "0.00",  
      "receipt\_subtotal\_display": "0.00"  
    },  
    "incidentals": "60.00",  
    "owner\_gross": "660.56",  
    "pricing\_row": null,  
    "kokomo\_share": "256.96",  
    "admin\_message": null,  
    "net\_base\_rate": "1284.80",  
    "booking\_source": "KYC",  
    "processing\_fee": "64.24",  
    "total\_expenses": "0",  
    "discount\_amount": "175.20",  
    "other\_adjustments": "0.00",  
    "requires\_admin\_flag": false,  
    "total\_owed\_to\_owner": "503.60",  
    "marina\_commons\_charge": "100",  
    "owner\_mapping\_message": "No yacht\_owner\_history record covers booking date 2026-09-30 11:00:00 for yacht e198c172-84e6-11f1-91af-02bd5776e1ab \- owner cannot be resolved.",  
    "owner\_mapping\_missing": true  
  },  
  "previous\_snapshot": {  
    "hours": "-734.00",  
    "end\_at": "2026-08-30 21:00:00",  
    "owner\_id": null,  
    "start\_at": "2026-09-30 11:00:00",  
    "yacht\_id": "e198c172-84e6-11f1-91af-02bd5776e1ab",  
    "base\_rate": "1460.00",  
    "fuel\_cost": "0.00",  
    "booking\_id": "879992091613423040",  
    "staff\_cost": "500",  
    "yacht\_name": "Miraculous",  
    "booking\_key": "805",  
    "booking\_row": {  
      "id": 805,  
      "raw": {  
        "id": 805,  
        "end\_at": "2026-08-30 21:00:00",  
        "tubing": "no",  
        "start\_at": "2026-09-30 11:00:00",  
        "yacht\_id": "f9c80a50-7f4b-11f1-91af-02bd5776e1ab",  
        "member\_id": null,  
        "tour\_type": "Sunset",  
        "amount\_due": "0.00",  
        "booking\_id": "879992091613423040",  
        "created\_at": "2026-07-17 10:40:00",  
        "created\_by": 5815,  
        "other\_cost": "0.00",  
        "booking\_fee": "0.00",  
        "points\_cost": 146,  
        "vessel\_name": "KYC Miraculous",  
        "e\_foil\_count": 0,  
        "fuel\_gallons": null,  
        "pickup\_point": null,  
        "dashboard\_url": "https://fareharbor.com/kokomoyachtclub/dashboard/?overlay=/contacts/8880888/bookings/d43f47a3-2376-44a9-a388-266e40a6a66e/",  
        "discount\_name": null,  
        "jet\_ski\_count": 0,  
        "other\_add\_ons": "No",  
        "sea\_bob\_count": 0,  
        "booking\_status": "scheduled",  
        "member\_id\_uuid": "5815fb3e-1336-4f50-a011-5a2a60149af0",  
        "number\_of\_kids": 1,  
        "staff\_gratuity": "0.00",  
        "adult\_beverages": "yes",  
        "catering\_option": "no",  
        "other\_cost\_desc": "",  
        "captain\_assigned": "unassigned",  
        "number\_of\_adults": 0,  
        "amount\_paid\_display": "0.00",  
        "discount\_percentage": null,  
        "balance\_after\_booking": 1386,  
        "invoice\_price\_display": "0.00",  
        "receipt\_taxes\_display": "0.00",  
        "receipt\_total\_display": "0.00",  
        "receipt\_subtotal\_display": "0.00"  
      },  
      "end\_at": "2026-08-30 21:00:00",  
      "tubing": "no",  
      "start\_at": "2026-09-30 11:00:00",  
      "member\_id": null,  
      "tour\_type": "Sunset",  
      "amount\_due": "0.00",  
      "booking\_id": "879992091613423040",  
      "created\_at": "2026-07-17 10:40:00",  
      "created\_by": 5815,  
      "other\_cost": "0.00",  
      "booking\_fee": "0.00",  
      "points\_cost": 146,  
      "vessel\_name": "KYC Miraculous",  
      "e\_foil\_count": 0,  
      "fuel\_gallons": null,  
      "other\_addons": "No",  
      "pickup\_point": null,  
      "seabob\_count": 0,  
      "source\_table": "booking\_fh",  
      "dashboard\_url": "https://fareharbor.com/kokomoyachtclub/dashboard/?overlay=/contacts/8880888/bookings/d43f47a3-2376-44a9-a388-266e40a6a66e/",  
      "discount\_name": null,  
      "jet\_ski\_count": 0,  
      "booking\_source": "KYC",  
      "booking\_status": "scheduled",  
      "member\_id\_uuid": "5815fb3e-1336-4f50-a011-5a2a60149af0",  
      "number\_of\_kids": 1,  
      "staff\_gratuity": "0.00",  
      "adult\_beverages": "yes",  
      "catering\_option": "no",  
      "other\_cost\_desc": "",  
      "captain\_assigned": "unassigned",  
      "number\_of\_adults": 0,  
      "pricing\_strategy": "points\_based",  
      "amount\_paid\_display": "0.00",  
      "discount\_percentage": null,  
      "balance\_after\_booking": 1386,  
      "invoice\_price\_display": "0.00",  
      "receipt\_taxes\_display": "0.00",  
      "receipt\_total\_display": "0.00",  
      "receipt\_subtotal\_display": "0.00"  
    },  
    "incidentals": "65.00",  
    "owner\_gross": "655.56",  
    "pricing\_row": null,  
    "kokomo\_share": "256.96",  
    "admin\_message": null,  
    "net\_base\_rate": "1284.80",  
    "booking\_source": "KYC",  
    "processing\_fee": "64.24",  
    "total\_expenses": "0",  
    "discount\_amount": "175.20",  
    "other\_adjustments": "0.00",  
    "requires\_admin\_flag": false,  
    "total\_owed\_to\_owner": "498.60",  
    "marina\_commons\_charge": "100",  
    "owner\_mapping\_message": "No yacht\_owner\_history record covers booking date 2026-09-30 11:00:00 for yacht e198c172-84e6-11f1-91af-02bd5776e1ab \- owner cannot be resolved.",  
    "owner\_mapping\_missing": true  
  },  
  "current\_snapshot\_hash": "820461a56c9c1fb2078d2849b7f938f7bd80188f2d42f9e24bbd870e9676c4b6",  
  "previous\_snapshot\_hash": "f34650b4685b5eeed6621545ca5dc9062128d344d7f23fe69031c8aca3d52d4e",  
  "is\_first\_snapshot": false,  
  "changed\_fields": \[  
    {  
      "field": "incidentals",  
      "previous\_value": "65.00",  
      "current\_value": "60.00"  
    },  
    {  
      "field": "owner\_gross",  
      "previous\_value": "655.56",  
      "current\_value": "660.56"  
    },  
    {  
      "field": "total\_owed\_to\_owner",  
      "previous\_value": "498.60",  
      "current\_value": "503.60"  
    }  
  \],  
  "last\_seen\_at": "2026-07-26 21:05:26",  
  "last\_recomputed\_at": "2026-07-26 21:05:26",  
  "ledger\_impact": \[\]  
} 
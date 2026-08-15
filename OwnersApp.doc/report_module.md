REPORT MODULE

1-GET /admin/reports/owner-earnings 

This endpoint retrieves an owner’s earnings for a selected date range. The admin can search for and select an owner by name, then choose a start date and an end date—for example, July 1 to August 1\. The endpoint will calculate and return the owner’s total earnings for all eligible bookings within that period.

Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/reports/owner-earnings?owner\_id=9391085e-0a76-11f1-baf6-02bd5776e1ab\&limit=100\&offset=0\&format=json' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODU4MDIxMzksImlhdCI6MTc4NTgwMDMzOX0.USa8e4hqSqON0a-VJy8jBShoJz\_\_xvWMtU1hy9CqU-s' 

Response   
{  
  "total": 2,  
  "limit": 100,  
  "offset": 0,  
  "filters": {  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "yacht\_id": null,  
    "booking\_source": null,  
    "booking\_status": null,  
    "start\_date": null,  
    "end\_date": null  
  },  
  "summary": {  
    "total\_net\_revenue": "1819.00",  
    "total\_owner\_gross": "1117.10",  
    "total\_kokomo\_share": "363.80",  
    "total\_marina\_commons\_charge": "100",  
    "total\_fuel\_cost": "400.0000",  
    "total\_ledger\_total": "0",  
    "total\_owner\_net": "1253.3000",  
    "total\_processing\_fee": "181.90",  
    "total\_staff\_cost": "500",  
    "total\_incidentals": "20.00",  
    "total\_bookings": 2  
  },  
  "rows": \[  
    {  
      "booking\_id": "87999209161342307",  
      "booking\_source": "KC",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "yacht\_id": "f9c80a50-7f4b-11f1-91af-02bd5776e1ab",  
      "yacht\_name": "Miraculous",  
      "start\_at": "2027-08-29 16:00:00",  
      "end\_at": "2026-08-31 02:00:00",  
      "hours": "-8726.00",  
      "booking\_status": "completed",  
      "contact": "Test User",  
      "base\_rate": "0",  
      "discount\_amount": "0",  
      "net\_revenue": "0",  
      "processing\_fee": "0",  
      "staff\_cost": "0",  
      "incidentals": "0",  
      "fuel\_gallons": "0.00",  
      "fuel\_cost": "0",  
      "marina\_commons\_charge": "0",  
      "kokomo\_share": "0",  
      "owner\_gross": "0",  
      "ledger\_total": "0",  
      "owner\_net": "0",  
      "requires\_admin\_flag": false,  
      "admin\_message": null  
    },  
    {  
      "booking\_id": "TEST-RALLY-001",  
      "booking\_source": "KYC",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "yacht\_name": "Rally Point",  
      "start\_at": "2026-08-10 10:00:00",  
      "end\_at": "2026-08-10 14:00:00",  
      "hours": "4.00",  
      "booking\_status": "scheduled",  
      "contact": null,  
      "base\_rate": "2140.00",  
      "discount\_amount": "321.00",  
      "net\_revenue": "1819.00",  
      "processing\_fee": "181.90",  
      "staff\_cost": "500",  
      "incidentals": "20.00",  
      "fuel\_gallons": "20.00",  
      "fuel\_cost": "400.0000",  
      "marina\_commons\_charge": "100",  
      "kokomo\_share": "363.80",  
      "owner\_gross": "1117.10",  
      "ledger\_total": "0",  
      "owner\_net": "1253.3000",  
      "requires\_admin\_flag": false,  
      "admin\_message": null  
    }  
  \]  
} 

2-GET /admin/reports/yacht-performance


This report shows how each yacht is performing.

It can include:

Yacht name  
Booking count  
Revenue  
Expenses  
Owner payout

Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/reports/yacht-performance?owner\_id=9391085e-0a76-11f1-baf6-02bd5776e1ab\&limit=100\&offset=0\&format=json' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODU4NDM1ODMsImlhdCI6MTc4NTg0MTc4M30.ZcBVwEwFrY8o0ZZ14vUAW3GVopFcM8Bph354tJh1or8' 

Response   
{  
  "total": 2,  
  "limit": 100,  
  "offset": 0,  
  "filters": {  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "yacht\_id": null,  
    "booking\_source": null,  
    "booking\_status": null,  
    "start\_date": null,  
    "end\_date": null  
  },  
  "summary": {  
    "total\_yachts": 2,  
    "total\_bookings": 2  
  },  
  "rows": \[  
    {  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "yacht\_name": "Rally Point",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "total\_bookings": 1,  
      "total\_net\_revenue": "1819.00",  
      "total\_owner\_earnings": "1253.3000",  
      "total\_fuel\_cost": "400.0000",  
      "total\_kokomo\_share": "363.80",  
      "total\_expenses": "0",  
      "average\_net\_revenue\_per\_booking": "1819.00"  
    },  
    {  
      "yacht\_id": "f9c80a50-7f4b-11f1-91af-02bd5776e1ab",  
      "yacht\_name": "Miraculous",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "total\_bookings": 1,  
      "total\_net\_revenue": "0",  
      "total\_owner\_earnings": "0",  
      "total\_fuel\_cost": "0",  
      "total\_kokomo\_share": "0",  
      "total\_expenses": "0",  
      "average\_net\_revenue\_per\_booking": "0"  
    }  
  \]  
} 

3-GET /admin/reports/booking-revenue 

The **Booking Revenue Report endpoint** shows the financial breakdown of bookings. It can be filtered by owner, yacht, booking source, booking status, and date range. For every booking, it returns details such as base rate, discount, net revenue, processing fee, staff cost, incidentals, fuel cost, Kokomo share, owner gross, ledger adjustments, and the final amount payable to the owner. It also provides a summary of all returned bookings, including total revenue, expenses, fuel cost, owner earnings, and booking count. In your response, it found two bookings for the selected owner, but only `TEST-RALLY-001` had finance values, so that booking produced the report totals. 

Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/reports/booking-revenue?owner\_id=9391085e-0a76-11f1-baf6-02bd5776e1ab\&limit=100\&offset=0\&format=json' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODU4NDM1ODMsImlhdCI6MTc4NTg0MTc4M30.ZcBVwEwFrY8o0ZZ14vUAW3GVopFcM8Bph354tJh1or8' 

Response   
{  
  "total": 2,  
  "limit": 100,  
  "offset": 0,  
  "filters": {  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "yacht\_id": null,  
    "booking\_source": null,  
    "booking\_status": null,  
    "start\_date": null,  
    "end\_date": null  
  },  
  "summary": {  
    "total\_net\_revenue": "1819.00",  
    "total\_owner\_gross": "1117.10",  
    "total\_kokomo\_share": "363.80",  
    "total\_marina\_commons\_charge": "100",  
    "total\_fuel\_cost": "400.0000",  
    "total\_ledger\_total": "0",  
    "total\_owner\_net": "1253.3000",  
    "total\_processing\_fee": "181.90",  
    "total\_staff\_cost": "500",  
    "total\_incidentals": "20.00",  
    "total\_bookings": 2  
  },  
  "rows": \[  
    {  
      "booking\_id": "87999209161342307",  
      "booking\_source": "KC",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "yacht\_id": "f9c80a50-7f4b-11f1-91af-02bd5776e1ab",  
      "yacht\_name": "Miraculous",  
      "start\_at": "2027-08-29 16:00:00",  
      "end\_at": "2026-08-31 02:00:00",  
      "hours": "-8726.00",  
      "booking\_status": "completed",  
      "contact": "Test User",  
      "base\_rate": "0",  
      "discount\_amount": "0",  
      "net\_revenue": "0",  
      "processing\_fee": "0",  
      "staff\_cost": "0",  
      "incidentals": "0",  
      "fuel\_gallons": "0.00",  
      "fuel\_cost": "0",  
      "marina\_commons\_charge": "0",  
      "kokomo\_share": "0",  
      "owner\_gross": "0",  
      "ledger\_total": "0",  
      "owner\_net": "0",  
      "requires\_admin\_flag": false,  
      "admin\_message": null  
    },  
    {  
      "booking\_id": "TEST-RALLY-001",  
      "booking\_source": "KYC",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "yacht\_name": "Rally Point",  
      "start\_at": "2026-08-10 10:00:00",  
      "end\_at": "2026-08-10 14:00:00",  
      "hours": "4.00",  
      "booking\_status": "scheduled",  
      "contact": null,  
      "base\_rate": "2140.00",  
      "discount\_amount": "321.00",  
      "net\_revenue": "1819.00",  
      "processing\_fee": "181.90",  
      "staff\_cost": "500",  
      "incidentals": "20.00",  
      "fuel\_gallons": "20.00",  
      "fuel\_cost": "400.0000",  
      "marina\_commons\_charge": "100",  
      "kokomo\_share": "363.80",  
      "owner\_gross": "1117.10",  
      "ledger\_total": "0",  
      "owner\_net": "1253.3000",  
      "requires\_admin\_flag": false,  
      "admin\_message": null  
    }  
  \]  
} 

4- GET /admin/reports/fuel-cost  
This is the **Fuel Cost Report endpoint**. It shows fuel usage and fuel cost for each booking, and it can be filtered by owner, yacht, booking source, and date range. In your response, the report found 2 bookings, but only 1 booking used fuel. The `TEST-RALLY-001` booking used `20` gallons, and its fuel cost was `400`, while the Miraculous booking had `0` gallons and `0` fuel cost. Therefore, the summary correctly shows `total_bookings = 2`, `bookings_with_fuel_usage = 1`, `total_gallons = 20`, and `total_fuel_cost = 400`. 

Curls 

curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/reports/fuel-cost?owner\_id=9391085e-0a76-11f1-baf6-02bd5776e1ab\&limit=100\&offset=0\&format=json' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODU4NDM1ODMsImlhdCI6MTc4NTg0MTc4M30.ZcBVwEwFrY8o0ZZ14vUAW3GVopFcM8Bph354tJh1or8' 

Response   
{  
  "total": 2,  
  "limit": 100,  
  "offset": 0,  
  "filters": {  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "yacht\_id": null,  
    "booking\_source": null,  
    "start\_date": null,  
    "end\_date": null  
  },  
  "summary": {  
    "total\_bookings": 2,  
    "bookings\_with\_fuel\_usage": 1,  
    "total\_gallons": "20.00",  
    "total\_fuel\_cost": "400.0000"  
  },  
  "rows": \[  
    {  
      "booking\_id": "87999209161342307",  
      "booking\_source": "KC",  
      "yacht\_id": "f9c80a50-7f4b-11f1-91af-02bd5776e1ab",  
      "yacht\_name": "Miraculous",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "start\_at": "2027-08-29 16:00:00",  
      "booking\_status": "completed",  
      "fuel\_gallons": "0.00",  
      "fuel\_cost": "0"  
    },  
    {  
      "booking\_id": "TEST-RALLY-001",  
      "booking\_source": "KYC",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "yacht\_name": "Rally Point",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "owner\_name": "testboatowner TestL",  
      "start\_at": "2026-08-10 10:00:00",  
      "booking\_status": "scheduled",  
      "fuel\_gallons": "20.00",  
      "fuel\_cost": "400.0000"  
    }  
  \]  
} 

5-GET /admin/reports/monthly-summary  
This gives one combined finance summary for each month. 

Curl   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/reports/monthly-summary?owner\_id=9391085e-0a76-11f1-baf6-02bd5776e1ab\&limit=100\&offset=0\&format=json' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODU4NDM1ODMsImlhdCI6MTc4NTg0MTc4M30.ZcBVwEwFrY8o0ZZ14vUAW3GVopFcM8Bph354tJh1or8' 

Response   
{  
  "total": 2,  
  "limit": 100,  
  "offset": 0,  
  "filters": {  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "yacht\_id": null,  
    "booking\_source": null,  
    "start\_date": null,  
    "end\_date": null  
  },  
  "summary": {  
    "total\_months": 2,  
    "total\_bookings": 2  
  },  
  "rows": \[  
    {  
      "month": "2027-08",  
      "total\_bookings": 1,  
      "total\_net\_revenue": "0",  
      "total\_owner\_earnings": "0",  
      "total\_kokomo\_share": "0",  
      "total\_fuel\_cost": "0",  
      "total\_expenses": "0"  
    },  
    {  
      "month": "2026-08",  
      "total\_bookings": 1,  
      "total\_net\_revenue": "1819.00",  
      "total\_owner\_earnings": "1253.3000",  
      "total\_kokomo\_share": "363.80",  
      "total\_fuel\_cost": "400.0000",  
      "total\_expenses": "0"  
    }  
  \]  
} 

6-GET /admin/reports/kc-vs-kyc

This compares KC bookings with KYC bookings.

curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/reports/kc-vs-kyc?owner\_id=9391085e-0a76-11f1-baf6-02bd5776e1ab\&limit=100\&offset=0\&format=json' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODU4NDM1ODMsImlhdCI6MTc4NTg0MTc4M30.ZcBVwEwFrY8o0ZZ14vUAW3GVopFcM8Bph354tJh1or8' 

Response   
{  
  "total": 2,  
  "limit": 100,  
  "offset": 0,  
  "filters": {  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "yacht\_id": null,  
    "booking\_status": null,  
    "start\_date": null,  
    "end\_date": null  
  },  
  "summary": {  
    "total\_bookings": 2,  
    "sources\_compared": 2  
  },  
  "rows": \[  
    {  
      "booking\_source": "KC",  
      "total\_bookings": 1,  
      "total\_net\_revenue": "0",  
      "total\_owner\_earnings": "0",  
      "total\_fuel\_cost": "0",  
      "total\_kokomo\_share": "0",  
      "average\_booking\_value": "0"  
    },  
    {  
      "booking\_source": "KYC",  
      "total\_bookings": 1,  
      "total\_net\_revenue": "1819.00",  
      "total\_owner\_earnings": "1253.3000",  
      "total\_fuel\_cost": "400.0000",  
      "total\_kokomo\_share": "363.80",  
      "average\_booking\_value": "1819.00"  
    }  
  \]  
} 

7-GET /admin/reports/ledger

This report shows ledger entries.

It can include:

Admin adjustments  
System audit delta rows  
Credits  
Debits  
Categories  
Status  
Created by

Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/reports/ledger?owner\_id=9391085e-0a76-11f1-baf6-02bd5776e1ab\&limit=100\&offset=0\&format=json' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODU4NDM1ODMsImlhdCI6MTc4NTg0MTc4M30.ZcBVwEwFrY8o0ZZ14vUAW3GVopFcM8Bph354tJh1or8' 

Response   
{  
  "total": 7,  
  "limit": 100,  
  "offset": 0,  
  "filters": {  
    "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
    "yacht\_id": null,  
    "category": null,  
    "entry\_type": null,  
    "status": null,  
    "start\_date": null,  
    "end\_date": null  
  },  
  "summary": {  
    "total\_entries": 7,  
    "total\_debit": "100.00",  
    "total\_credit": "40.00",  
    "net": "60.00"  
  },  
  "rows": \[  
    {  
      "id": "f00d0404-5336-49e1-8dbc-ffbdd17a9d85",  
      "booking\_id": "TEST-RALLY-001",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Water incidentals",  
      "category": "Incidental",  
      "srq\_cost": 20,  
      "mark\_up\_percentage": 0,  
      "chargeable\_cost": 20,  
      "expense\_date": "2026-08-04T03:55:00",  
      "source": "admin",  
      "created\_by": "admin",  
      "status": "active",  
      "created\_at": "2026-08-03T22:26:11",  
      "old\_value": null,  
      "new\_value": null,  
      "delta\_amount": null  
    },  
    {  
      "id": "1b885f19-5a7d-4413-b2f3-cef9752b6378",  
      "booking\_id": "TEST-RALLY-001",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "credit",  
      "expense\_item": "Total Owed To Owner delta",  
      "category": "Payout",  
      "srq\_cost": 20,  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": 20,  
      "expense\_date": "2026-08-03T23:40:29",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-08-03T23:40:29",  
      "old\_value": 1233.3,  
      "new\_value": 1253.3,  
      "delta\_amount": 20  
    },  
    {  
      "id": "b536503c-0697-4a7e-9e22-3fe8d4de2b0d",  
      "booking\_id": "TEST-RALLY-001",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "credit",  
      "expense\_item": "Incidentals delta",  
      "category": "Incidental",  
      "srq\_cost": 20,  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": 20,  
      "expense\_date": "2026-08-03T23:40:28",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-08-03T23:40:28",  
      "old\_value": 40,  
      "new\_value": 20,  
      "delta\_amount": \-20  
    },  
    {  
      "id": "9088fe82-9bc4-4761-90d5-1ec7806b9bc8",  
      "booking\_id": "TEST-RALLY-001",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Total Owed To Owner delta",  
      "category": "Payout",  
      "srq\_cost": 20,  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": 20,  
      "expense\_date": "2026-08-03T22:30:45",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-08-03T22:30:45",  
      "old\_value": 1253.3,  
      "new\_value": 1233.3,  
      "delta\_amount": \-20  
    },  
    {  
      "id": "8ba8cd61-36a8-41fc-a917-a73f6436432a",  
      "booking\_id": "TEST-RALLY-001",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Incidentals delta",  
      "category": "Incidental",  
      "srq\_cost": 20,  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": 20,  
      "expense\_date": "2026-08-03T22:30:44",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-08-03T22:30:44",  
      "old\_value": 20,  
      "new\_value": 40,  
      "delta\_amount": 20  
    },  
    {  
      "id": "1ce78c6e-d2c4-4f2d-bb27-1cdfabe1b8e8",  
      "booking\_id": "TEST-RALLY-001",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Total Owed To Owner delta",  
      "category": "Payout",  
      "srq\_cost": 20,  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": 20,  
      "expense\_date": "2026-08-03T22:26:26",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-08-03T22:26:26",  
      "old\_value": 1273.3,  
      "new\_value": 1253.3,  
      "delta\_amount": \-20  
    },  
    {  
      "id": "eae8cec2-4c68-4668-b5b7-bce4cdd29687",  
      "booking\_id": "TEST-RALLY-001",  
      "yacht\_id": "2e41d18a-69ea-11f0-a559-02c9ed925fd3",  
      "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
      "entry\_type": "debit",  
      "expense\_item": "Incidentals delta",  
      "category": "Incidental",  
      "srq\_cost": 20,  
      "mark\_up\_percentage": null,  
      "chargeable\_cost": 20,  
      "expense\_date": "2026-08-03T22:26:26",  
      "source": "system",  
      "created\_by": null,  
      "status": "active",  
      "created\_at": "2026-08-03T22:26:26",  
      "old\_value": 0,  
      "new\_value": 20,  
      "delta\_amount": 20  
    }  
  \]  
}  

YACHT MODULE ENDPOINTS

GET/admin/yachts/

This endpoint will give all the yachts and there is also filter where can search any yacht through its name and the owner id 

curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/yachts/' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODM1MTYzOTIsImlhdCI6MTc4MzUxNDU5Mn0.MdoiuWG\_jULkLFXGoiGUoXOXvkRzeQFYrGnX7JbXb88' 

Response   
\[  
  {  
    "yacht\_id": "706e36c5-f694-11f0-baf6-02bd5776e1ab",  
    "name": "Andiamo",  
    "capacity": 13,  
    "size\_feet": 58,  
    "geography\_id": "93abef70-2679-11f0-a559-02c9ed925fd3",  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[  
      {  
        "ownership\_id": "24",  
        "owner\_id": "9391085e-0a76-11f1-baf6-02bd5776e1ab",  
        "owner\_name": "Kenneth Cobbs",  
        "owner\_email": "hasnaat@iusdigitalsolutions.com",  
        "owner\_number": ""  
      }  
    \]  
  },  
  {  
    "yacht\_id": "6ee25fbb-b64a-11f0-a4f7-02bd5776e1ab",  
    "name": "Boundless",  
    "capacity": 13,  
    "size\_feet": 40,  
    "geography\_id": "93abf3da-2679-11f0-a559-02c9ed925fd3",  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[\]  
  },  
  {  
    "yacht\_id": "57b06998-fd13-11f0-baf6-02bd5776e1ab",  
    "name": "Bravo",  
    "capacity": 13,  
    "size\_feet": 100,  
    "geography\_id": null,  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[\]  
  },  
  {  
    "yacht\_id": "2201df6d-bbaf-11f0-a4f7-02bd5776e1ab",  
    "name": "Breaking Away",  
    "capacity": 13,  
    "size\_feet": 48,  
    "geography\_id": "93abf3da-2679-11f0-a559-02c9ed925fd3",  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[\]  
  },  
  {  
    "yacht\_id": "62fe37c5-37c9-11f1-91af-02bd5776e1ab",  
    "name": "Cats Meow",  
    "capacity": 13,  
    "size\_feet": 46,  
    "geography\_id": "93abf3da-2679-11f0-a559-02c9ed925fd3",  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[\]  
  },  
  {  
    "yacht\_id": "93239883-25ae-11f0-a559-02c9ed925fd3",  
    "name": "Congetta",  
    "capacity": 13,  
    "size\_feet": 42,  
    "geography\_id": "93abf3da-2679-11f0-a559-02c9ed925fd3",  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[\]  
  },  
  {  
    "yacht\_id": "3d1f46a4-a8d6-11f0-a4f7-02bd5776e1ab",  
    "name": "Exit Strategy",  
    "capacity": 10,  
    "size\_feet": 54,  
    "geography\_id": "93abef70-2679-11f0-a559-02c9ed925fd3",  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[\]  
  },  
  {  
    "yacht\_id": "1652a498-c3d9-11f0-baf6-02bd5776e1ab",  
    "name": "Fountaine Pajot",  
    "capacity": 13,  
    "size\_feet": 44,  
    "geography\_id": null,  
    "make": null,  
    "year": null,  
    "status": "available",  
    "current\_status": "Available",  
    "owners": \[\]  
  },


3- get/admin/yacht/yacht\_id  
Admin can search a specific yacht through yachts id   
Curls   
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/yachts/6585dbf9-5f7f-4499-a9f5-08bb170e4205' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODM1MTAxOTQsImlhdCI6MTc4MzUwODM5NH0.fKwZ2JlUfhJJ5i68RF8wV9cw8Gr3WeKhuoR86nhld0Y' 

Response 

{  
  "yacht\_id": "6585dbf9-5f7f-4499-a9f5-08bb170e4205",  
  "name": "testyacht",  
  "capacity": 10,  
  "size\_feet": 60,  
  "geography\_id": "93439-343483-9483",  
  "make": "string",  
  "year": 0,  
  "status": "available",  
  "current\_status": "Available",  
  "owners": \[\]  
} 


5- post/admin/yachts/yachts\_id/owner

This endpoint is to assign a yacht to the owner ,like if we add a new yacht we can assign  owner 

Curls   
curl \-X 'POST' \\  
  'http://127.0.0.1:8000/admin/yachts/6585dbf9-5f7f-4499-a9f5-08bb170e4205/owners' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODM1MTIwNzYsImlhdCI6MTc4MzUxMDI3Nn0.e5dvf5lJnJlHiOiIzh2jbr7EU43tiMxE3a\_cIK6vgZM' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '{  
  "owner\_id": "e3963356-7a48-11f1-91af-02bd5776e1ab"  
}' 

Response   
{  
  "yacht\_id": "6585dbf9-5f7f-4499-a9f5-08bb170e4205",  
  "name": "testyacht",  
  "capacity": 10,  
  "size\_feet": 60,  
  "geography\_id": "93439-343483-9483",  
  "make": "string",  
  "year": 0,  
  "status": "available",  
  "current\_status": "Available",  
  "owners": \[  
    {  
      "ownership\_id": "87",  
      "owner\_id": "e3963356-7a48-11f1-91af-02bd5776e1ab",  
      "owner\_name": "Test Owner",  
      "owner\_email": "testowner1@example.com",  
      "owner\_number": "5551234567"  
    }  
  \]  
} 

6- delete/admin/yachts/yacht\_id/owners/owner\_id 

This endpoint is to remove a yacht owner , like if a yachts has a owner we can delete the particular yachts owner 

curl \-X 'DELETE' \\  
  'http://127.0.0.1:8000/admin/yachts/6585dbf9-5f7f-4499-a9f5-08bb170e4205/owners/e3963356-7a48-11f1-91af-02bd5776e1ab' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ1Nzg0OTYsImlhdCI6MTc4NDU3NjY5Nn0.dbQ77nPAKTgTs6kfkanZlfezFjx3a57XaEMvBBXpms0' 

Response  
{  
  "status": "success",  
  "yacht\_id": "6585dbf9-5f7f-4499-a9f5-08bb170e4205",  
  "owner\_id": "e3963356-7a48-11f1-91af-02bd5776e1ab"  
} 

	

## **1\. Get All Geographies**

**Purpose**

Returns all available geographies. The frontend should call this endpoint to populate the Geography dropdown while creating or editing a yacht.

**Method**

GET /admin/geographies  
curl \-X 'GET' \\  
  'http://127.0.0.1:8000/admin/geographies/' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ2MjM2MDEsImlhdCI6MTc4NDYyMTgwMX0.vZxLtqW3hmSRph-ZUNKOpDNqaptHMhuOAFtGBBmSnSo' 

Response \[  
  {  
    "id": "93abf26b-2679-11f0-a559-02c9ed925fd3",  
    "name": "Anna Maria Island"  
  },  
  {  
    "id": "948f6015-2765-11f0-a559-02c9ed925fd3",  
    "name": "Bradenton"  
  },  
  {  
    "id": "93abef70-2679-11f0-a559-02c9ed925fd3",  
    "name": "Sarasota"  
  },  
  {  
    "id": "93abf3da-2679-11f0-a559-02c9ed925fd3",  
    "name": "St. Petersburg / Tampa"  
  },  
  {  
    "id": "f3eed8c6-81b3-11f1-91af-02bd5776e1ab",  
    "name": "Tampa"  
  },  
  {  
    "id": "948f222a-2765-11f0-a559-02c9ed925fd3",  
    "name": "Venice"  
  }  
\] 

## **Create Yacht**

**Purpose**

**This API is used to create a new yacht in the system.**

**Before calling this endpoint, the frontend should first fetch the list of available geographies using the Get Geographies API and display the geography names in a dropdown. When the admin selects a geography, the frontend should send the corresponding `geography_id` along with the yacht details in the request body.**

**Method**

POST /admin/yachts  
curl \-X 'POST' \\  
  'http://127.0.0.1:8000/admin/yachts/' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ2MjM2MDEsImlhdCI6MTc4NDYyMTgwMX0.vZxLtqW3hmSRph-ZUNKOpDNqaptHMhuOAFtGBBmSnSo' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '{  
  "name": "testyacht22",  
  "capacity": 99,  
  "size\_feet": 99,  
  "geography\_id": "948f6015-2765-11f0-a559-02c9ed925fd3",  
  "make": "string",  
  "year": 0,  
  "status": "available"

}'

Response   
curl \-X 'POST' \\  
  'http://127.0.0.1:8000/admin/yachts/' \\  
  \-H 'accept: application/json' \\  
  \-H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYTU2NmI2MTUtNzE5YS0xMWYxLTkxYWYtMDJiZDU3NzZlMWFiIiwidXNlcm5hbWUiOiJhZG1pbiIsInJvbGUiOiJhZG1pbiIsInR5cGUiOiJhY2Nlc3MiLCJleHAiOjE3ODQ2MjM2MDEsImlhdCI6MTc4NDYyMTgwMX0.vZxLtqW3hmSRph-ZUNKOpDNqaptHMhuOAFtGBBmSnSo' \\  
  \-H 'Content-Type: application/json' \\  
  \-d '{  
  "name": "testyacht22",  
  "capacity": 99,  
  "size\_feet": 99,  
  "geography\_id": "948f6015-2765-11f0-a559-02c9ed925fd3",  
  "make": "string",  
  "year": 0,  
  "status": "available"  
}'  

## **Update Yacht**

### **Description**

This API is used to update the details of an existing yacht.

When editing a yacht, the frontend should again fetch the list of geographies and display them in the dropdown. If the admin selects a new geography, the frontend should send the selected `geography_id` along with the updated yacht details.

The backend updates the yacht information and adds the selected geography mapping if it does not already exist.

PUT /admin/yachts/{yacht\_id}

{  
  "yacht\_id": "ad7ebf7f-5461-4aae-a3e4-535bc7ef50e9",  
  "name": "test23",  
  "capacity": 0,  
  "size\_feet": 0,  
  "geography\_id": "93abf3da-2679-11f0-a559-02c9ed925fd3",  
  "make": "string",  
  "year": 0,  
  "status": "string",  
  "current\_status": "Available",  
  "owners": \[\]  
} 

Response  
{  
  "yacht\_id": "ad7ebf7f-5461-4aae-a3e4-535bc7ef50e9",  
  "name": "test23",  
  "capacity": 0,  
  "size\_feet": 0,  
  "geography\_id": "93abf3da-2679-11f0-a559-02c9ed925fd3",  
  "make": "string",  
  "year": 0,  
  "status": "string",  
  "current\_status": "Available",  
  "owners": \[\]  
} 
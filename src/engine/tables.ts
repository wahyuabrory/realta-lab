// Start data for the maintenance programs (…M…). The field names come from the guide, the rows are practice data.
// First line of a block: program | fields. Next lines: rows. Edited rows are kept in db.rec[program].
import HOTEL from "../hotel";
import { roomsOf, setupOf } from "../hotel/profile";
import type { DB, Row } from "./db";
export const key = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40);
const RAW = `
HTM00100|Parameter|Value
Check In Time|14:00
Check Out Time|12:00
Allow Check In to Dirty Room|No
Need Deposit Before Check In|No
Revenue Department|FO
Publish Rate Code|RACKBF
Average Room Rate|Exclude Compliment and House Use
Room Charge Time|At Night Audit

HTM00200|Payment Term Code|Payment Term Description|Credit Limit|Guarantee|Allowed Payment
CASH|Guest pays all charges|2000000|None|Cash, Card
CL|Company pays all charges|10000000|AR Account|City Ledger
RCL|Company pays room only|5000000|AR Account|City Ledger, Cash, Card
DEP|Advance deposit|3000000|Deposit|Cash, Card, Transfer

HTM00300|Code|Description
CORP|Corporate Group
TOUR|Tour Group
MICE|Meeting Group
GOV|Government Group

HTM00400|Code|Description
VIPSET|Prepare VIP set up
XBED|Put extra bed
PICKUP|Pick up at airport
CALL|Call the guest

HTM00500|Level|Description
1|Front Desk Supervisor
2|Front Office Manager
3|General Manager

HTM01100|Code|Description
KNG|King Bed
TWN|Twin Bed
DBL|Double Bed

HTM01200|Code|Description
STD|Standard Category
FAM|Family Category
STE|Suite Category

HTM01300|Code|Description
A|Main Tower

HTM01500|Code|Description
CNR|Corner room
CON|Connecting room
NSM|Non smoking
CTV|City view
LFT|Near the lift

HTM02100|Code|Description
ROOM|Room preparation
FOOD|Food and beverage
LOC|Room location

HTM02110|Code|Description|Special Request Type
HIFL|High floor|LOC
NOSM|Non smoking room|ROOM
BABY|Baby cot|ROOM
XPIL|Extra pillow|ROOM
LATE|Late arrival|ROOM
HALAL|Halal food only|FOOD
CONN|Connecting room|LOC

HTM02200|Code|Description|Abreviation
VIP 1|Owner and government|V1
VIP 2|Director of a company|V2
VIP 3|Regular guest|V3

HTM02300|Code|Description|Abreviation
HON|Honeymoon|HM
BDAY|Birthday|BD
INC|Incognito|IC
DIS|Needs help to walk|DS

HTM02400|Code|Description
CAR|Hotel car
SHU|Airport shuttle
TAXI|Taxi

HTM02410|Code|Description|Type|Transport Id|Driver Name
T01|Hotel Car 1|CAR|L 1000 XX|Driver One
T02|Airport Shuttle|SHU|L 2000 XX|Driver Two

HTM03100|Code|Name|Description|Amount
HIGH|High season|Added to every rate in high season|100000
WEEKEND|Weekend|Added on Friday and Saturday|50000

HTM03200|Code|Description|Category|Charge Base|Amount|Service Charge Percentage|Tax 1 Percentage
ROOM|Room only|Room|By Room|0|10|10
BF|Breakfast|Food|By Pax|75000|10|10
XBED|Extra bed|Room|By Room|200000|10|10

HTM03300|Sequence|Code|Description
1|RACK|Rack Class
2|CORP|Corporate Class
3|OTA|Online Class
4|GRP|Group Class
5|FREE|Free Class

HTM03310|Code|Description
PUB|Public rates
CON|Contract rates

HTM04400|Card|Class|Rate Code
GOLD|All|RACKBF
GOLD|All|CORP

HTM05100|Code|Description
BUS|Business
LEI|Leisure
MEE|Meeting
GOV|Government
FAM|Family visit

HTM05200|Code|Description|Short Description
TRN|Transient|TRN
GRP|Group|GRP

HTM05210|Code|Description|Market Segment Group
FIT|Individual|TRN
CORP|Corporate|TRN
OTA|Online agent|TRN
GOV|Government|TRN
GROUP|Group|GRP

HTM05300|Hotel ID / Name|Address|Total Room|Published Rate|Remark
Sample Hotel North|Surabaya|120|700000|Same star level
Sample Hotel Center|Surabaya|90|650000|Near the mall
Sample Hotel East|Surabaya|150|800000|New hotel

HTM06120|Period|Market Segment|Paying|Revenue (Local)
2026-12|FIT|250|180000000
2026-12|CORP|260|180000000
2026-12|OTA|230|150000000
2026-12|GROUP|130|110000000

HTM07100|Booker Type|Valid From|Point Base|Point|Calculation Base
SEC|2026-01-01|Room Nights|10|1
HR|2026-01-01|Room Revenue|1|100000

HTM09000|Parameter|Value
Market Segment|OTA
Primary SOB|OTA
Payment Term|CL
Guarantee Type|AR Account
Cancel Reason|Guest changed the plan
Reservation User|ADMIN

HSM00100|Parameter|Value
Local Country Code|Indonesia
Currency|IDR
Decimal Digits for Billing|0
Next Number Folio|100012

HSM00200|Code|Description
FO|Front Office Section
HK|Housekeeping Section
ENG|Engineering Section
FBS|Restaurant Section
IT|IT Section

HSM00210|Department|Department Name|Section
FO|Front Office|FO
HK|Housekeeping|HK
ENG|Engineering|ENG
FBS|F&B Service|FBS
IT|Information Technology|IT

HSM00300|Reason Code|Reason Description|Reason Type
C01|Guest changed the plan|Cancellation
C02|Double booking|Cancellation
C03|Flight is cancelled|Cancellation
C04|Rate is too high|Cancellation
M01|AC problem|Move Room
M02|TV problem|Move Room
M03|Guest request|Move Room
M04|Upgrade|Move Room
M05|Noise|Move Room
R01|AC repair|Maintenance
R02|TV repair|Maintenance
R03|Water leak|Maintenance
R04|Door lock|Maintenance
R05|Painting|Maintenance
O01|Guest changed the order|Outlet
O02|Wrong input|Outlet
O03|Item not available|Outlet
O04|Complaint|Outlet
T01|Wrong rate|Rate Change
T02|Manager approval|Rate Change

HSM00400|Code|Action Description
PREP|Prepare
CHECK|Check
REPAIR|Repair
INFORM|Inform the guest
DELIVER|Deliver to the room

HSM01100|Id Type|Description|Masked
KTP|Indonesian ID card|Yes
PASS|Passport|Yes
SIM|Driving license|Yes

HSM01200|Code|Description
GOLF|Golf
SWIM|Swimming
READ|Reading

HSM02110|Code|Description
SEA|South East Asia
EU|Europe
OCE|Oceania

HSM02200|Code|Description|Nationality|Region|Currency|Phone Cd
Indonesia|Indonesia|Indonesian|SEA|IDR|62
Singapore|Singapore|Singaporean|SEA|SGD|65
Malaysia|Malaysia|Malaysian|SEA|MYR|60
Australia|Australia|Australian|OCE|AUD|61
United Kingdom|United Kingdom|British|EU|GBP|44

HSM03100|Code|Description
DIR|Direct sources
IND|Indirect sources

HSM03110|Code|Description|Source Type
Direct|Direct to hotel|DIR
Phone|Telephone|DIR
Walk In|Walk in|DIR
Sales|Sales team|DIR
OTA|Online travel agent|IND

HSM03200|Code|Description
TRN|Transient
GRP|Group

HSM03210|Code|Description
IND|Individual table
BUS|Business table

HSM03220|Code|Category Description|Category
FIT|Individual|TRN
CORP|Corporate|TRN
OTA|Online agent|TRN
GOV|Government|TRN
GROUP|Group|GRP

HSM04100|Code|Description
ROOM|Room charge
FB|Food and beverage
LDRY|Laundry
OTH|Other charge

HSM04200|Payment Term Code|Payment Term Description|Credit Limit|Guarantee
CASH|Guest pays all charges|2000000|None
CL|City ledger|10000000|AR Account

HSM04300|Code|Description|Max Service Charge|Max Revenue Tax
STD|Hotel standard|10|10
FREE|No service and no tax|0|0

HSM11000|Report|Print|Copies
Guest In House List|Yes|2
Room Status|Yes|1
Expected Arrival|Yes|1
Guest Ledger|Yes|1

HKM00100|Parameter|Value
Lost and Found Limit to Keep (days)|90
Loan Item Must Be Returned Before Check Out|Yes
Room Attendant Assignment|By Section

HKM00200|Code|Description
VAL|Valuable
NON|Not valuable

HKM00210|Code|Description|Category Table
ELEC|Electronic|VAL
DOC|Document and card|VAL
CLOT|Clothes|NON
ACC|Accessories|NON

HKM00300|Code|Description|Unit
IRON|Iron|Pcs
IBOARD|Iron board|Pcs
ADAPT|Power adapter|Pcs
UMBR|Umbrella|Pcs
HDMI|HDMI cable|Pcs
PRAY|Prayer mat|Pcs

CSM00100|User|Module Restriction|Outlet Restriction|Split Restriction
ADMIN|No|No|No
FO01|HT|No|No
FB01|PS|REST, BAR|No
NAUDIT|No|No|No

CSM00200|Code|Description
CC|Credit Card
DC|Debit Card

CSM00210|Credit Card|Card Type|Fee %|AR Account|Active
VISA|CC|1.8|C-0004|Yes
MASTER|CC|1.8|C-0004|Yes
JCB|CC|2|C-0004|Yes

CSM00220|Debit Card|Card Type|Bank Code|Active
GPN|DC|B0001|Yes
QRIS|DC|B0001|Yes

CSM00300|Voucher Code|Department|Voucher Journal|Description|Amount
VC100|SM|230-0002|Food voucher|100000
VC500|SM|230-0002|Room voucher|500000

PSM00100|Parameter|Value
Default Discount Type|NONE
Print Draft Before Bill|No
Max FB Time Zone|4

PSM00200|Disc. Type Code|Description|Disc %|Valid Date - To
NONE|No discount|0|2027-12-31
STAFF|Staff meal|25|2027-12-31
PROMO|December promotion|10|2026-12-31

PSM00300|Waiter Code|User ID|Name|Allow Settle
W01|FB01|Waiter One|Yes
W02||Waiter Two|No
W03||Waiter Three|No

PSM00400|Ctg 1 Code|Description|Category Type
Food|Food|Food
Beverage|Beverage|Beverage
Laundry|Laundry|Others

PSM00410|Ctg 3 Code|Description
MAIN|Main course
SNCK|Snack
SOFT|Soft drink

PSM00500|Service Code|Description|Short Name|Open Item|Cooking Time|Pickup Time
OPENF|Open food|OPEN F|Yes|15|5
OPENB|Open beverage|OPEN B|Yes|5|2

PSM00600|Code|Description
FB|Food and beverage outlet
Retail|Retail outlet

PSM00900|Officer Code|Name|Active|Dept. Section
OFF01|General Manager|Yes|ANG
OFF02|FB Manager|Yes|FBS
OFF03|Sales Manager|Yes|SM

PSM00950|Code|First Name|Last Name|Dept Section|Active
E001|Raka|Pratama|FO|Yes
E002|Bayu|Saputra|FBS|Yes
E003|Sari|Utami|HK|Yes

PSM01100|Transaction|Apv Option
Delete Item After Kitchen|With Approval
Cancel Bill|With Approval
Discount|Without Approval
Compliment|With Approval

PSM01200|Outlet|Category 1|Period|Mode|Cover|Revenue
REST|Food|2026-12|Period Total|2400|170000000
REST|Beverage|2026-12|Period Total|1800|35000000
BAR|Beverage|2026-12|Period Total|700|25000000
RMSV|Food|2026-12|Period Total|300|28000000

PSM01210|Outlet|Time Zone|Seat|Food Cover|Food Revenue|Bev. Revenue
REST|Breakfast|80|1300|80000000|8000000
REST|Lunch|80|500|40000000|12000000
REST|Dinner|80|600|50000000|15000000

PSM01300|Code|Description
REG|Regular menu
SET|Set menu

PSM01350|Code|Description|Menu Class|Outlet|Service|Price
PKG01|Lunch set|SET|REST|M001 + D001|80000
PKG02|Steak dinner set|SET|REST|M002 + D003|210000

PSM03000|Parameter|Value
Export Sales Interface|Off
Next Date to Process|2026-12-01

BQM00100|Parameter|Value
Reservation Status|Tentative
Payment Term|DEP
Supervisor|ADMIN
Revenue Department|FBS
No Show Charge|100
Cancellation Charge|50

BQM00200|Payment Term Code|Payment Term Description|Credit Limit|Guarantee
DEP|Deposit 50 percent|0|Deposit
CL|City ledger|50000000|AR Account

BQM00300|Code|Action Description
SETUP|Set up the room
SOUND|Check sound system
WIFI|Check WiFi for the event
CLEAN|Clean after event

BQM01100|Code|Description
VEN|Venue rental
FB|Food and beverage

BQM01200|Code|Description
AV|Audio and visual
FUR|Furniture

BQM01300|Code|Description
DEC|Decoration
MUS|Music

BQM01400|Code|Description
U-Shape|U shape
Classroom|Classroom
Theater|Theater
Round Table|Round table
Board Room|Board room

BQM01500|Code|Description|Hours|Amount
FULL|Full day|8|5000000
HALF|Half day|4|3000000
WED|Wedding|6|15000000

BQM01600|Code|Description
CB|Coffee break
BUF|Buffet
SETM|Set menu

BQM01700|Code|Description
MEET|Meeting
WEDD|Wedding
BDAY|Birthday
SEMI|Seminar

BQM01900|Code|Description|Service Charge Percentage|Tax 1 Percentage
VEN|Venue rental|10|10
FB|Banquet food|10|10

BQM02000|Code|Description
BALL|Ballroom complex
MEET|Meeting room complex

BQM03100|Supplier Id/Name|Address|Phone / Fax|Contact Person Name
Sample Decoration|Surabaya|0800-222-001|Event desk
Sample Music|Surabaya|0800-222-002|Event desk

BQM03200|Code|Description|Category|Charged|Available Quantity|Price
PROJ|LCD projector|AV|Yes|4|500000
SCRN|Screen|AV|No|4|0
MIC|Wireless microphone|AV|No|10|0
LAPT|Laptop|AV|Yes|2|350000
FLIP|Flip chart|FUR|No|6|0

BQM03300|Code|Description|Category|Charged|Price
DECO|Table decoration|DEC|Yes|1500000
BAND|Acoustic band|MUS|Yes|3000000

BQM04100|Code|Description|Menu Class|Sub Menu Rate
CB1|Coffee break one time|CB|45000
LUN|Buffet lunch|BUF|150000
DIN|Buffet dinner|BUF|175000
SET1|Set menu wedding|SETM|250000

BQM05100|Code|Description|Work Time/Hour|DW Cost/Hour
WAIT|Banquet waiter|8|25000
COOK|Banquet cook|8|30000
TECH|Sound technician|8|35000

BQM11100|Booker Type|Valid From|Point|Calculation base
SEC|2026-01-01|5|1000000

BQM12100|Period|Venue|Paying Event|Venue Revenue|Food Revenue
2026-12|Meeting A|15|45000000|20000000
2026-12|Ballroom|3|30000000|25000000

NAM00100|Report|Print|Copies
Guest Ledger|Yes|1
Consolidate Daily Revenue|Yes|2
Cashier Summary|Yes|1
Room Charge List|Yes|1
Room Count Sheet|No|1

IAM00100|Parameter|Value
Cash Clearance|110-0001
Guest Ledger|120-0001
Advance Deposit|250-0001
Tip|230-0001
Paid Out/Refund|110-0001
Department|ANG

IAM00200|Code|Property|Journal Code
HTL02|Sister hotel|120-0002

IAM00300|Parameter|Value
Interface Type|CSV file
Output Folder|INTERFACE
Next Date to Process|2026-12-01

SMM00100|Group Code|Name
LOG|Logistic companies
GOV|Government offices

SMM00120|Code|Description
EJ|East Java
JKT|Jakarta

SMM00130|Code|Description
ONL|Online agent
OFF|Offline agent

SMM00300|External Interface ID|External Interface Name|Use Mapping
CHM|Channel manager|Yes

SMM00310|Company ID|External Company ID
TA0001|CHM-1001

SMM00400|Sales ID|Name|User ID|Active
SL01|Sales Executive One||Yes
SL02|Sales Executive Two||Yes

SMM00410|Code|Description
VISIT|Visit
CALL|Telephone call
MAIL|E-mail
ENT|Entertain

SMM00500|Area Code|Description
SBY|Surabaya
SDA|Sidoarjo

SMM00520|Code|Description
SEC|Secretary
HR|HR staff

SMM00600|Code|Name|Class Code|Disc %
GOLD|Gold Card|G|15
SILV|Silver Card|S|10

SMM00700|Card Number|First Name|Family Name|Privilege Card|Expired Date|Active
G-0001|John|Smith|GOLD|2027-12-31|Yes
S-0001|Ayu|Lestari|SILV|2027-06-30|Yes
S-0002|Rina|Kusuma|SILV|2026-06-30|Yes

GSM00100|SMTP ID|SMTP Server|SMTP Port|Support SSL|General Email Address
MAIN|smtp.example.com|587|Yes|hotel@example.com

GSM00200|Table|Enable Audit
Reservation|Yes
Folio|Yes
User Profile|Yes
Room Status|Yes

GSM00300|Code|Description
ROOMS|Rooms division
FNB|Food and beverage division
ADM|Admin division

GSM00400|Code|Description|Active
ROOMS|Rooms division|Yes
FNB|Food and beverage division|Yes
ADM|Admin division|Yes

GSM00500|Department|Center|Active
FO|ROOMS|Yes
HK|ROOMS|Yes
FBS|FNB|Yes
FBP|FNB|Yes
ANG|ADM|Yes
IT|ADM|Yes

GSM00900|Position|Department|User ID
DH|FO|FOM01
DH|HK|HKM01
DH|FBS|FBM01
DH|FBP|CHEF01
DH|ENG|ENG01
DH|IT|ITM01
DH|SM|SAL01
DH|PUR|PM01
DH|CLUB|CLUB1
DH|ANG|CA01
PM|All|PM01
CC|All|CC01
CA|All|CA01
FC|All|FC01
GM|All|GM01

GSM01000|Code|Transaction Name|Prefix|Length of Number|Using Approval|Approval Mode
400010|Purchase Request|PR-|5|Yes|Hierarchy
400050|Market List|ML-|5|Yes|Hierarchy
400060|Direct Order|DO-|5|Yes|Hierarchy
400065|Beverage and Groceries Order|BG-|5|Yes|Hierarchy
400070|Standing Order|SO-|5|Yes|Hierarchy
410010|Purchase Order for PR|PO-|5|Yes|Hierarchy
410050|Purchase Order for ML|POM-|5|Yes|Hierarchy
410060|Purchase Order for Direct Order|POD-|5|Yes|Hierarchy
410065|Purchase Order for Bev & Grocery Order|POB-|5|Yes|Hierarchy
410070|Purchase Order for Standing Order|POS-|5|Yes|Hierarchy
420010|Local Goods Receipt|RR-|5|Yes|Hierarchy
425010|Return to Vendor|RTV-|5|Yes|Hierarchy
500020|Store Requisition|SR-|5|Yes|Hierarchy
500030|Inter Outlet Request|IOR-|5|Yes|Hierarchy
510010|Transfer Out|TO-|5|Yes|Hierarchy
520010|Usage Out|USE-|5|Yes|Hierarchy
530010|Expense Out|IO-|5|Yes|Hierarchy
540020|Inventory In|II-|5|Yes|Hierarchy
595010|Stock Take|ST-|5|Yes|Hierarchy
110010|Purchase Invoice|API-|5|Yes|Hierarchy
120010|Purchase Return and Notes|ACN-|5|Yes|Hierarchy
180010|Payment to Supplier|WPS-|5|Yes|Hierarchy
180020|Refund|WFS-|5|Yes|Hierarchy
190010|Cash Payment Journal|CPJ-|5|Yes|Hierarchy
190020|Check Payment Journal|KPJ-|5|Yes|Hierarchy
190030|Wire Transfer Payment Journal|WPJ-|5|Yes|Hierarchy
190040|CB Transfer Payment|TRF-|5|Yes|Hierarchy
200010|Asset Acquisition|FAQ-|5|Yes|Hierarchy
900010|Receipt Journal|CRJ-|5|Yes|Hierarchy
900020|Receive from Customer|WRC-|5|Yes|Hierarchy
900030|Customer Invoice|ARI-|5|Yes|Hierarchy
900040|Adjustment and Recurring Journal|ADJ-|5|Yes|Hierarchy
900050|Recipe and Expense Transfer|RT-|5|Yes|Hierarchy

GSM01200|Code|Currency Name|Local Currency Rate|Date
IDR|Indonesian Rupiah|1|2026-12-01
USD|US Dollar|16000|2026-12-01
SGD|Singapore Dollar|12000|2026-12-01
AUD|Australian Dollar|10500|2026-12-01

GSM01300|Account Number|Account Name|BS/IS|D/C
110|Cash|Balance Sheet|Debit
120|Receivable|Balance Sheet|Debit
210|Payable|Balance Sheet|Credit
400|Revenue|Income Statement|Credit
600|Expense|Income Statement|Debit

GSM01500|Journal Code|Journal Description|GL Account Code|Active
AP01|A/P Trade|210-0001|Yes
AR01|City Ledger|120-0002|Yes
INV1|Food Inventory|130-0001|Yes
INV2|Beverage Inventory|130-0002|Yes
INV3|General Inventory|130-0003|Yes

GSM02100|Journal Group Code|Journal Group Description|Journal Code
CORP|Corporate customer|AR01

GSM02200|Journal Group Code|Journal Group Description|Journal Code
TRADE|Trade supplier|AP01

GSM02300|Journal Group Code|Journal Group Description|Journal Code
FOOD|Food product|INV1
BEV|Beverage product|INV2
GEN|General product|INV3

GSM02400|Journal Group Code|Journal Group Description|Account
FOOD|Food service|400-0002
BEV|Beverage service|400-0003
LDRY|Laundry service|400-0004

GSM02500|Journal Group Code|Journal Group Description|Account
REP|Repair|600-0005
OFF|Office|600-0009

GSM03100|Category Code|Category Description|Category Group
CO|Company|CORP
TA|Travel agent|AGENT

GSM03110|Category Code|Category Description|Category Group
CL|City ledger customer|AR
CC|Card company|AR

GSM03200|Category Code|Category Description|Category Group
FB|Food and beverage supplier|TRADE
IT|IT supplier|TRADE
GEN|General supplier|TRADE

GSM03300|Category Code|Category Description|Category Group
Food|Food|FNB
Beverage|Beverage|FNB
General|General supplies|SUP

GSM03400|Category Code|Category Description|Category Group
FOOD|Food service|FNB
LDRY|Laundry service|OTH

GSM03500|Category Code|Category Description|Category Group
REP|Repair and maintenance|EXP
SVC|Outside service|EXP

GSM04500|Expenditure ID|Expenditure Name|Unit|Journal Group|Category
E001|Printer repair|Job|REP|REP
E002|Internet service|Month|OFF|SVC

GSM04700|Type|Code|Description|Journal Code|Active
OTHER|M01|Other income|AR01|Yes

GSM04800|Code|Description|By Dept|Account
IT|IT expense|Yes|600-0003
SUP|Guest supplies|Yes|600-0002
FOOD|Cost of food|Yes|500-0001

GSM04900|Tax Code|Tax Name|Tax Type|Tax %|Active
VATIN|VAT In|In|11|Yes
PB1|Hotel and restaurant tax|Out|10|Yes
NONE|No tax|In|0|Yes

GSM05010|Code|Description
DH|Dept Head
PM|Purchasing Manager
CC|Cost Controller
CA|Chief Accounting
FC|Financial Controller
GM|General Manager

GSM05110|Code|Description
Mr|Mister
Mrs|Misses
Ms|Miss
Dr|Doctor

GSM05120|Code|Description
ISL|Islam
KRI|Christian
KAT|Catholic
HIN|Hindu
BUD|Buddhist
KON|Confucian

GSM05130|Code|Description
EMP|Employee
ENT|Entrepreneur
STU|Student

GSM05200|Code|Description
LOG|Logistic
BANK|Banking
EDU|Education

GSM05300|Code|Description
EN|English
ID|Indonesian

GSM05410|Code|Description
KTP|Indonesian ID card
PASS|Passport
SIM|Driving license

GSM06300|Term Code|Term Description|Number Of Days
COD|Cash on delivery|0
N14|14 days|14
N30|30 days|30

GSM06400|Message Code|Message
M001|Please pay before the due date.
M002|Thank you for staying with us.

GSM06500|Date|Description
2026-12-25|Christmas Day
2027-01-01|New Year

GSM07100|Subject|Group|Used|Phone|Notes
IT support|Internal|Yes|0|Call the IT office first
Hospital|Emergency|Yes|119|Ambulance

GSM07200|Number|Subject|Group|Used|Notes
P-01|Password policy|IT|Yes|Do not share a password. Change it after a reset.
P-02|Backup policy|IT|Yes|Check the backup after every night audit.
P-03|Key card policy|Front Office|Yes|Verify the guest before you make a second key.

GSM07300|Program Right|User ID
Change room rate|ADMIN
Rebate|ADMIN
Void bill|ADMIN

GSM07400|User ID|Program|Access
PUR01|Purchase Request|Enable Display Price
HK01|Store Requisition|Disable Display Price

GSM22000|Year|Period Mode|No Of Period
2026|Normal Calendar|12
2027|Normal Calendar|12

SAM00200|Line of Business Code|Line of Business
HTL|Hotel
GLF|Golf

SAM01000|Company Id|Company|Address|Line Of Bussiness|Tax Name
HTL01|Hotel Latihan Surabaya|Surabaya|HTL|Hotel Latihan Surabaya

SAM01600|Task|Source|Target|Status
Copy menu access|HTL01|HTL02|Ready

SAM02100|Template Id|Subject|Text
RSVCONF|Reservation confirmation|Dear guest, your reservation is confirmed.
INVOICE|Invoice|Dear customer, please find the invoice.

SAM02200|Merge Id|Template|Send To
MM01|RSVCONF|Guests arriving tomorrow

GLM00100|Parameter|Value
Automatically Commit Approved Journal|No
Allow Cancel Soft Close|Yes
Retained Earning Account|310-0001
Suspense Account|119-0001
Inter Company|No

GLM00200|Sub Module|Code|Description
AP|AP01|Accounts payable journal
CB|CB01|Cash and bank journal
IC|IC01|Inventory journal
PJ|PJ01|Purchasing journal
FA|FA01|Fixed asset journal

GLM00300|Statistic Account|Period|Amount
Room available|2026-12|1240
Room sold|2026-12|870

GLM00400|Code|Description|Weight
FLAT|Same every month|100
HIGH|High season|120

GLM00600|Code|Description|Type
BS|Balance sheet|Balance Sheet
PL|Profit and loss|Income Statement

GLM00900|Code|Description|MIS Type
MIS1|Monthly statistics|Statistics
MIS2|Monthly accounts|Accounts

APM00100|Parameter|Value
Default Department|ANG
Enable Back Date Transaction|Yes
Allow Cancel Soft Close|Yes

ARM00100|Parameter|Value
AR Department|ANG
Credit Card Transfer|By night audit
Allow Cancel Soft Close|Yes

ARM00200|Code|Property|Journal Code
HTL02|Sister hotel|120-0002

ARM00300|Code|Area Name
SBY|Surabaya
JKT|Jakarta

ARM00600|Company ID|AR Customer ID
CMP001|C-0001
CMP002|C-0002
TA0001|C-0003

ARM01100|Parameter|Value
Interface Type|CSV file
Next Batch Number|1

CBM00100|Parameter|Value
AP Payment Schedule Status|Optional
Enable Back Date Transaction|Yes
Check Clearing Account|119-0001
Allow Cancel Soft Close|Yes

FAM00100|Parameter|Value
Depreciation Starts|Month after acquisition
Allow Cancel Soft Close|Yes

FAM00200|Code|Description
FISCAL|Fiscal
COMM|Commercial

FAM00300|Tax Category|Category Description|Tax Type|Life (Months)
G1|Group 1, 4 years|FISCAL|48
G2|Group 2, 8 years|FISCAL|96

FAM00400|Category Code|Category Description|Category Group|Asset Account
IT|IT equipment|EQP|150-0002
KIT|Kitchen equipment|EQP|150-0001
FUR|Furniture|FUR|150-0002

FAM00500|Tr. Code|Transaction Description|User ID
510010|Fixed asset acquisition|ADMIN
510080|Fixed asset sale|ADMIN

PJM00100|Parameter|Value
PR Approval|Yes
Enable PO without PR|Yes
Default Over Received %|0
Default Tax Code|VATIN

PJM01100|Code|Description|Allocation Description|Warehouse Name
IT|IT request|IT expense|MAIN
KIT|Kitchen request|Cost of food|KIT

PJM01200|Product|Supplier|Unit Price|Currency|Lead Time|Minimum Order
F001|S-0001|178000|IDR|1|5
F004|S-0001|28500|IDR|1|10
B001|S-0002|2750|IDR|2|48
G001|S-0004|9400|IDR|3|20
G005|S-0003|27500|IDR|3|5

PJM01210|Product|Supplier|Priority
F001|S-0001|1
B001|S-0002|1
G005|S-0003|1

PJM01300|Code|Description
NRM|Normal receiving
CON|Consignment

ICM00100|Parameter|Value
Average Cost By|Property
Restrict Request Quantity over On Hand|No
Mandatory Transaction Header Description|No
Allow Cancel Soft Close|Yes

ICM00200|Code|Journal Code
HTL02|120-0002

ICM01200|Department|Allocation Code
IT|IT
HK|SUP
FBP|FOOD

ICM01300|Code|Description|Allocation Description|Warehouse Name
BARREQ|Bar request|Cost of beverage|BAR
HKREQ|Housekeeping request|Guest supplies|HK

ICM02100|Product|Standard Cost|Cost Date
F001|180000|2026-12-01
F002|42000|2026-12-01
B001|2800|2026-12-01

ICM02200|Outlet|Category 1|Inventory Warehouse|Deduct Inventory
REST|Food|KIT|Yes
REST|Beverage|BAR|Yes
BAR|Beverage|BAR|Yes
RMSV|Food|KIT|Yes

DFM00100|Warehouse|Selected
MAIN|Yes
KIT|Yes
BAR|Yes

DFM00200|Product Type|Selected
Food|Yes
Beverage|Yes

DFM00300|Recipe Type|Selected
Food|Yes
Beverage|Yes

DFM00400|Code|Description|Cost Type|Trans. Type
SM|Staff meal|FD - Food|D - Deduct To Cost
SP|Spoilage|FD - Food|A - Add To Cost
CPL|Compliment|FD - Food|D - Deduct To Cost

DFM01000|Code|Title|Type Description|Format Description
DF1|Daily food cost|FD - Food|R - Reconciliation
DF2|Daily beverage cost|BV - Beverage|R - Reconciliation

RCM00100|Parameter|Value
Manual Recipe Numbering|Yes
Misc Production Cost (MPC) %|5

RCM00300|Code|Description
CUT|Cut
BOIL|Boil
FRY|Fry

RCM00400|Product|Method|Waste %
F001|CUT|8
F002|CUT|12

RCM00500|Category Code|Category Description|Category Group
MAIN|Main course|FOOD
DRINK|Drink|BEV

RCM00700|Code|Package|Pax|Item|Note
PM01|Buffet lunch 20 pax|20|M001, M003, D001|Change by season

RCM00900|Recipe Category|Outlet|Deduct
MAIN|REST|Yes
DRINK|BAR|Yes

GFM00100|Parameter|Value
Approval Flag|No
Next Document Number|1

GFM00200|Club Code|Club Name|Number of Course|Golf Outlet
GC01|Practice Golf Club|2|REST

GFM00250|Course|PAR|Pace Of Play (minutes)|Combination
North|36|135|North + South
South|36|135|South + North

GFM00300|Golf Club|Tee Time Interval|Start Time - End Time|Booking Days Restriction
GC01|15|06:00 - 15:00|30

GFM00400|Package Code|Package Name|Holes|Package For|Price
WD18|Weekday 18 holes|18|Guest|900000
WE18|Weekend 18 holes|18|Guest|1400000
MB18|Member 18 holes|18|Member|300000
WD09|Weekday 9 holes|9|Guest|550000

GFM00450|Market Segment|Rate Segment
FIT|Guest
CORP|Corporate

GFM00500|Passport No|Golf Club|Passport Status
P001|GC01|Active
P002|GC01|Active
P003|GC01|Active
P004|GC01|Active
P005|GC01|Active

GFM00600|Caddy Id|Caddy Name|Gender|Working Type|Status
CD01|Caddy One|F|Permanent|Active
CD02|Caddy Two|F|Permanent|Active
CD03|Caddy Three|M|Part Time|Active
CD04|Caddy Four|F|Permanent|Active

GFM00700|Locker No|Golf Club|Locker Status
L001|GC01|Active
L002|GC01|Active
L003|GC01|Active
L004|GC01|Active

GFM00800|Card Id|Card Name|Card Validity|Disc %
DC10|Discount card 10|Periodically|10

GFM00900|Start Date|End Date|Course|Reason
2026-12-20|2026-12-20|South|Green repair

GFM01000|Competitor Code|Competitor Name|No. Of Holes|Status
CP01|Sample Golf East|18 holes|Active
CP02|Sample Golf West|18 holes|Active

GFM01100|Service|Holes|Price
Cart rental|18|250000
Cart rental|9|150000
Club rental|18|350000

GFM01200|Benefit Id|Benefit Name|Status
BN01|Free locker|Active

GFM01300|Agent Code|Agent Name|Online Agent
AG01|Sample Golf Agent|Yes

GFM01400|Sales Id|Sales Name|Status
GS01|Golf Sales One|Active

GFM01500|Code|Consignment|Contact Person
CN01|Sample Cart Rental|Office

GFM01600|Cart Code|Cart Description|Cart Capacity|Active
CT01|Cart 1|2|Yes
CT02|Cart 2|2|Yes
CT03|Cart 3|4|Yes

GFM01700|Date|Remarks|Active
2026-12-01|Course is open|Yes

GFM08000|Last Name|First Name|Gender|Mobile No
Tan|Kevin|M|0800-000-102
Lee|Daniel|M|0800-000-109

DRM00100|Driving Range|Description|Rate Base|Player Residence
DR01|Practice Driving Range|By Balls|Local

DRM01100|Code|Description
BALL|Ball
CLUB|Club rental

DRM01200|Code|Description|Category|Amount
B50|50 balls|BALL|60000
B100|100 balls|BALL|110000
CLB|Club rental|CLUB|50000

DRM02000|Code|Description
G|Ground floor
U|Upper floor

DRM02100|Code|Description
STD|Standard bay
VIP|VIP bay

DRM02200|Bay Number|Area|Bay Type|Status
01|G|STD|Active
02|G|STD|Active
03|G|STD|Active
04|G|VIP|Active
05|U|STD|Active
06|U|STD|Active

DRM03100|Rate Code|Description|Bay Type|Price
STD50|Standard 50 balls|STD|60000
STD100|Standard 100 balls|STD|110000
VIP100|VIP 100 balls|VIP|180000

DRM04100|Code|Description
Local|Local player
Foreign|Foreign player

DRM21200|Online Agent|Rate Code|Active
AG01|STD100|Yes

DRM21211|Online Agent|Rate Code|Public
AG01|STD100|Yes

DRM21212|Online Agent|Rate Code|Member Club
AG01|STD100|MC01

DRM21213|Online Agent|Rate Code|Privilege Card
AG01|STD100|GOLD

DRM21400|Online Agent|Bay Type|Online Code
AG01|STD|ST

MBM00100|Club ID|Club Name|Club Type|Status
MC01|Practice Golf Members|GOLF|Active

MBM00200|Club Type ID|Club Type Name|Active
GOLF|Golf membership|Yes
FIT|Fitness membership|Yes

MBM00300|Corporate ID|Corporate Name|AR Customer
MCP01|PT Contoh Logistik|C-0001

MBM01100|Category ID|Category Name|Active
CLOC|Local company|Yes

MBM01200|Category ID|Category Name|Active
IREG|Regular|Yes
ISEN|Senior|Yes

MBM01300|Supplementary Type ID|Supplementary Name|Member ID Prefix|Status
SPO|Spouse|S|Active
CHD|Child|C|Active

MBM01400|Class ID|Class Name|Validity Type|Period Dues|Status
CGLD|Corporate Gold|Yearly|15000000|Active

MBM01500|Class ID|Class Name|Validity Type|Initiation Fee|Period Dues|Status
IGLD|Individual Gold|Yearly|10000000|750000|Active
ISLV|Individual Silver|Yearly|5000000|500000|Active

MBM02100|Certificate Type|Description|Validity Type|Price
FND|Founder certificate|Life Time|50000000

MBM02200|Source Code|Description|Source Type
DIR|Direct sale|Individual
CRP|Company sale|Corporate

MBM02300|Source Code|First Name|Last Name|AR Customer
DIR|Owner|Practice|C-0001

MBM03000|Letter Id|Letter Description
WEL|Welcome letter
SUS|Suspension letter
TER|Termination letter
`;
export interface Tab { f: string[]; k: string[]; rows: Row[]; num: boolean[]; param: boolean }
export const parse = (text: string): Record<string, Tab> => Object.fromEntries(text.trim().split(/\n\n+/).map((b) => {
  const [h, ...r] = b.split("\n"), [pid, ...f] = h!.split("|"), k = f.map(key), raw = r.map((x) => x.split("|"));
  const num = f.map((n, i) => !/code|floor|period|date|phone|number|bay|year|transaction|room (from|to)/i.test(n) && raw.every((x) => /^-?\d+(\.\d+)?$/.test(x[i] ?? "")));
  return [pid!, { f, k, num, param: f[0] === "Parameter", rows: raw.map((x, n) => ({ id: `S${n + 1}`, ...Object.fromEntries(k.map((y, i) => [y, num[i] ? Number(x[i]) : x[i] ?? ""])) })) }];
}));
/** the last block of a program wins: general setup, then the setup of the hotel profile */
export const TABLES: Record<string, Tab> = parse([RAW.trim(), setupOf(roomsOf(HOTEL), HOTEL.types, HOTEL.venues), (HOTEL.tables ?? "").trim()].filter(Boolean).join("\n\n"));
export const tab = (db: DB, pid: string): Row[] => (db.rec[pid] as Row[] | undefined) ?? TABLES[pid]?.rows ?? [];
/** rows that can be changed: the start rows are copied to the hotel data on the first change */
export const own = (db: DB, pid: string): Row[] => (db.rec[pid] as Row[] | undefined) ?? (db.rec[pid] = structuredClone(TABLES[pid]?.rows ?? []));
/** choices for a field: [code, "code name"] */
export const pick = (db: DB, pid: string, only = "", name = 1): [string, string][] => { const t = TABLES[pid]!; return tab(db, pid).filter((r) => !only || r[t.k[2] ?? ""] === only).map((r) => { const c = String(r[t.k[0]!] ?? ""), n = String(r[t.k[name] ?? ""] ?? ""); return [c, n && n !== c ? `${n}` : c]; }); };
export const reasons = (db: DB, type: string): string[] => tab(db, "HSM00300").filter((r) => r.reason_type === type).map((r) => String(r.reason_description));
export const param = (db: DB, pid: string, name: string) => String(tab(db, pid).find((r) => r.parameter === name)?.value ?? "");
export const rec = (db: DB, k: string): Row[] => (db.rec[k] ??= []) as Row[];
export const see = (db: DB, k: string): Row[] => (db.rec[k] ?? []) as Row[];

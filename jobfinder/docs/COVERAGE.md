# Coverage report

Generated 2026-12-06 by `python -m app.cli coverage` from the employer registry and the most recent scan. The same information is live in the app under **Source Health** and **Employer Directory**.

A site is listed as *monitored* only if its integration ran successfully at the last check.

| State | Employers |
|---|---|
| Monitored directly (worked at last check) | 113 |
| Integration failed at last check | 1 |
| Integration available but switched off | 23 |
| Covered through a shared board (SchoolSpring, AISNE, State/Commonwealth portals…) | 103 |
| Not monitored (reason given) | 70 |

## Job boards and aggregators

| Source | Method | Last status | Listings | Relevant |
|---|---|---|---|---|
| Adzuna (aggregates many US job boards) – free key | adzuna | needs API key |  |  |
| CareerOneStop / NLx (EmployRI and MassHire JobQuest postings) – free key, approval required | careeronestop | needs API key |  |  |
| Google Jobs via JSearch (LinkedIn, Indeed, Glassdoor, ZipRecruiter listings) – paid key | jsearch | needs API key |  |  |
| Google Jobs via SerpApi (alternative to JSearch) – free/paid key | serpapi_google_jobs | needs API key |  |  |
| Jooble – free key | jooble | needs API key |  |  |
| USAJOBS (federal vacancies) – free key | usajobs | needs API key |  |  |
| AISNE independent-school job board | aisne | ok | 120 | 56 |
| Chronicle of Higher Education Jobs – Rhode Island listings | madgex_search | ok | 236 | 110 |
| EASFAA financial aid job board (Eastern Association of Student Financial Aid Administrators) | html | ok | 7 | 7 |
| HigherEdJobs category feeds (financial aid, admissions, registrar, student affairs, advising, admin) | higheredjobs_rss | ok | 149 | 104 |
| Inside Higher Ed Careers (30-mile radius RSS) | madgex_rss | ok | 120 | 59 |
| SchoolSpring (all K-12 districts, charter & independent schools in the region) | schoolspring | ok | 2081 | 353 |

## Monitored directly (worked at last check)

| Employer | Sector | Location | Platform | Listings | Relevant |
|---|---|---|---|---|---|
| Achievement First Rhode Island (non-teaching board) | K-12 | Providence, RI | greenhouse | 12 | 8 |
| Achievement First Rhode Island (teaching board) | K-12 | Providence, RI | greenhouse | 113 | 5 |
| Big Brothers Big Sisters of Rhode Island (Ocean State) | Nonprofit | Providence, RI | html | 2 | 2 |
| Bishop Stang High School | K-12 | North Dartmouth, MA | html | 2 | 2 |
| Blackstone Valley Community Health Care | Healthcare admin | Pawtucket, RI | adp_wfn | 22 | 10 |
| Blackstone Valley Prep Mayoral Academy | K-12 | Cumberland, RI | adp_wfn | 10 | 1 |
| Blue Cross & Blue Shield of Rhode Island | Healthcare admin | Providence, RI | workday | 15 | 8 |
| Bridgewater State University | Higher ed | Bridgewater, MA | peopleadmin | 87 | 23 |
| Brown University | Higher ed | Providence, RI | workday | 109 | 61 |
| Brown University Health (formerly Lifespan) | Healthcare admin | Providence, RI | workday | 1537 | 512 |
| Bryant University | Higher ed | Smithfield, RI | peopleadmin | 27 | 9 |
| CT State Community College - Quinebaug Valley campus | Higher ed | Danielson, CT | jazzhr | 61 | 27 |
| CVS Health | Healthcare admin | Woonsocket, RI | phenom | 307 | 145 |
| Care New England | Healthcare admin | Providence, RI | jibe | 502 | 122 |
| Child & Family | Nonprofit | Middletown, RI | jazzhr | 11 | 7 |
| Children's Friend | Nonprofit | Providence, RI | adp_wfn | 21 | 8 |
| Citizens for Citizens | Nonprofit | Fall River, MA | html | 0 | 0 |
| City of Attleboro | Government | Attleboro, MA | civicplus | 8 | 1 |
| City of Cranston | Government | Cranston, RI | html | 3 | 2 |
| City of East Providence | Government | East Providence, RI | html | 10 | 9 |
| City of Fall River | Government | Fall River, MA | revize | 4 | 3 |
| City of Newport | Government | Newport, RI | html | 4 | 3 |
| City of Providence | Government | Providence, RI | wordpress | 29 | 20 |
| City of Taunton | Government | Taunton, MA | civicplus | 1 | 1 |
| City of Warwick | Government | Warwick, RI | civicplus | 7 | 5 |
| Commonwealth of Massachusetts - MassCareers (Executive Branch agencies) | Government | Boston, MA | taleo | 743 | 304 |
| Community College of Rhode Island | Higher ed | Warwick, RI | teamtailor | 23 | 6 |
| Community Visiting Nurse Association | Healthcare admin | Attleboro, MA | html | 1 | 1 |
| Comprehensive Community Action Program (CCAP) | Nonprofit | Cranston, RI | paylocity_page | 32 | 17 |
| Crossroads Rhode Island | Nonprofit | Providence, RI | paylocity_page | 12 | 8 |
| Day One | Nonprofit | Providence, RI | rss | 3 | 3 |
| Dorcas International Institute of Rhode Island | Nonprofit | Providence, RI | bamboohr | 5 | 3 |
| East Bay Community Action Program | Nonprofit | East Providence, RI | pinpoint | 36 | 15 |
| Excel Academy Rhode Island | K-12 | Providence, RI | jobvite | 42 | 11 |
| Federal Hill House | Nonprofit | Providence, RI | html | 0 | 0 |
| Goodwill of Southern New England | Nonprofit | Providence, RI | paylocity_page | 59 | 19 |
| Hockomock Area YMCA | Nonprofit | North Attleborough, MA | ukg_ready | 32 | 12 |
| HopeHealth (Home & Hospice Care of RI) | Healthcare admin | Providence, RI | adp_wfn | 38 | 8 |
| J. Arthur Trudeau Memorial Center | Nonprofit | Warwick, RI | paylocity_page | 18 | 8 |
| Johnson & Wales University | Higher ed | Providence, RI | pageup | 78 | 16 |
| Landmark Medical Center (Prime Healthcare) | Healthcare admin | Woonsocket, RI | icims | 750 | 142 |
| Leadership Rhode Island | Nonprofit | Providence, RI | html | 0 | 0 |
| Massachusetts HRD Civil Service exams (NEOGOV 'massachusetts') | Government | Statewide, MA | neogov | 106 | 55 |
| Massachusetts Trial Court (incl. Bristol County courts and Probation) | Government | Statewide, MA | pageup | 27 | 14 |
| Meeting Street | Nonprofit | Providence, RI | paylocity_page | 26 | 7 |
| Narragansett Bay Commission | Government | Providence, RI | jazzhr | 2 | 1 |
| Newport County Community Mental Health Center | Healthcare admin | Middletown, RI | paylocity_page | 19 | 8 |
| Nonviolence Institute | Nonprofit | Providence, RI | rss | 20 | 20 |
| Ocean State Media (Rhode Island PBS / The Public's Radio) | Nonprofit | Providence, RI | rippling | 3 | 2 |
| Onward We Learn (formerly The College Crusade of Rhode Island + College Visions) | Nonprofit | Providence, RI | paylocity_page | 1 | 1 |
| People Incorporated | Nonprofit | Fall River, MA | clearcompany | 153 | 97 |
| Perspectives Corporation | Nonprofit | Warwick, RI | html | 21 | 21 |
| Planned Parenthood of Southern New England | Healthcare admin | Providence, RI | lever | 13 | 5 |
| Point32Health (Tufts Health Plan / Harvard Pilgrim) | Healthcare admin | Providence, RI | workday | 36 | 26 |
| Porter and Chester Institute | Higher ed | Brockton, MA | adp_wfn | 66 | 4 |
| Portsmouth Abbey School | K-12 | Portsmouth, RI | html | 1 | 1 |
| Providence After School Alliance | Nonprofit | Providence, RI | html | 2 | 2 |
| Providence College | Higher ed | Providence, RI | neogov | 39 | 18 |
| Providence Community Health Centers | Healthcare admin | Providence, RI | adp_wfn | 35 | 17 |
| Providence Country Day School | K-12 | East Providence, RI | html | 0 | 0 |
| Providence Housing Authority | Government | Providence, RI | adp_wfn | 12 | 10 |
| RIHousing (Rhode Island Housing and Mortgage Finance Corp.) | Government | Providence, RI | adp_wfn | 1 | 1 |
| Rhode Island Airport Corporation | Government | Warwick, RI | ukg_ready | 6 | 4 |
| Rhode Island Blood Center | Healthcare admin | Providence, RI | icims | 22 | 6 |
| Rhode Island College | Higher ed | Providence, RI | peopleadmin | 49 | 17 |
| Rhode Island Commerce Corporation | Government | Providence, RI | html | 3 | 2 |
| Rhode Island Community Food Bank | Nonprofit | Providence, RI | adp_wfn | 2 | 2 |
| Rhode Island Infrastructure Bank | Government | Providence, RI | html | 1 | 1 |
| Rhode Island KIDS COUNT | Nonprofit | Providence, RI | html | 2 | 2 |
| Rhode Island Primary Care Physicians Corporation (RIPCPC) | Healthcare admin | Cranston, RI | greenhouse | 9 | 2 |
| Rhode Island School of Design | Higher ed | Providence, RI | workday | 24 | 9 |
| Rhode Island School of Design - Faculty Postings | Higher ed | Providence, RI | peopleadmin | 12 | 0 |
| Roger Williams University | Higher ed | Bristol, RI | madgex_search | 1 | 0 |
| SSTAR (Stanley Street Treatment and Resources) | Healthcare admin | Fall River, MA | html | 27 | 14 |
| Salve Regina University | Higher ed | Newport, RI | madgex_search | 30 | 11 |
| South County Health | Healthcare admin | Wakefield, RI | healthcaresource | 113 | 23 |
| Southcoast Health | Healthcare admin | Fall River, MA | icims | 343 | 78 |
| State of Rhode Island (Executive Branch, Judiciary and other state agencies) | Government | Providence, RI | workday | 72 | 42 |
| Steppingstone Inc. | Nonprofit | Fall River, MA | paylocity_page | 17 | 11 |
| Stonehill College | Higher ed | Easton, MA | neogov | 12 | 5 |
| Sturdy Health (Sturdy Memorial Hospital) | Healthcare admin | Attleboro, MA | workday | 171 | 38 |
| The Met School (Metropolitan Regional Career & Technical Center) - Edlio jobs page | K-12 | Providence, RI | html | 6 | 2 |
| The Pennfield School | K-12 | Portsmouth, RI | html | 0 | 0 |
| Town of Blackstone (MA) | Government | Blackstone, MA | civicplus | 5 | 2 |
| Town of Bristol (RI) | Government | Bristol, RI | civicplus | 2 | 2 |
| Town of Burrillville | Government | Burrillville, RI | civicplus | 2 | 1 |
| Town of Cumberland | Government | Cumberland, RI | civicplus | 1 | 0 |
| Town of East Greenwich | Government | East Greenwich, RI | civicplus | 1 | 1 |
| Town of Foster | Government | Foster, RI | civicplus | 1 | 0 |
| Town of Mansfield (MA) | Government | Mansfield, MA | civicplus | 2 | 2 |
| Town of Narragansett | Government | Narragansett, RI | civicplus | 4 | 1 |
| Town of North Attleborough (incl. North Attleborough Public Schools postings) | Government | North Attleborough, MA | civicplus | 26 | 7 |
| Town of North Kingstown | Government | North Kingstown, RI | civicplus | 1 | 1 |
| Town of North Providence | Government | North Providence, RI | wordpress | 1 | 0 |
| Town of North Smithfield | Government | North Smithfield, RI | civicplus | 1 | 0 |
| Town of Norton (MA) | Government | Norton, MA | civicplus | 10 | 7 |
| Town of Plainville (MA) | Government | Plainville, MA | civicplus | 4 | 1 |
| Town of Portsmouth (RI) | Government | Portsmouth, RI | civicplus | 5 | 2 |
| Town of Seekonk | Government | Seekonk, MA | bamboohr | 2 | 0 |
| Town of Somerset (MA) | Government | Somerset, MA | civicplus | 2 | 1 |
| Town of South Kingstown | Government | Wakefield, RI | neogov | 3 | 2 |
| Town of Westport (MA) | Government | Westport, MA | revize | 8 | 4 |
| Town of Wrentham (MA) | Government | Wrentham, MA | civicplus | 4 | 4 |
| Tri-County Community Action Agency | Nonprofit | Johnston, RI | adp_wfn | 25 | 10 |
| Trinity Repertory Company | Nonprofit | Providence, RI | paylocity_page | 2 | 2 |
| United Way of Rhode Island | Nonprofit | Providence, RI | adp_wfn | 2 | 1 |
| Universal Technical Institute | Higher ed | Norwood, MA | jibe | 190 | 54 |
| University of Massachusetts Dartmouth | Higher ed | North Dartmouth, MA | pageup | 44 | 13 |
| University of Rhode Island | Higher ed | Kingston, RI | peopleadmin | 70 | 25 |
| West Bay Collaborative | Nonprofit | Warwick, RI | paylocity_page | 8 | 5 |
| Wheaton College (Massachusetts) | Higher ed | Norton, MA | peopleadmin | 28 | 8 |
| YMCA of Greater Providence | Nonprofit | Providence, RI | adp_wfn | 50 | 22 |
| Year Up United (Providence site) | Higher ed | Providence, RI | workday | 17 | 15 |

## Integration failed at last check

| Employer | Sector | Location | Platform | Listings | Relevant | Error |
|---|---|---|---|---|---|---|
| Rhode Island Public Transit Authority | Government | Providence, RI | html |  |  | HTTP 403 from https://www.ripta.com/careers-page |

## Integration available but switched off

| Employer | Sector | Location | Platform | Listings | Relevant |
|---|---|---|---|---|---|
| AS220 | Nonprofit | Providence, RI | html |  |  |
| Attleboro Housing Authority | Government | Attleboro, MA | html |  |  |
| College Unbound | Higher ed | Providence, RI | html |  |  |
| Community Counseling of Bristol County | Healthcare admin | Taunton, MA | html |  |  |
| Community Preparatory School | K-12 | Providence, RI | html |  |  |
| Fall River Housing Authority | Government | Fall River, MA | html |  |  |
| Kent County Water Authority | Government | West Warwick, RI | html |  |  |
| Providence Housing Development Corp (Diocese of Providence) | Nonprofit | Providence, RI | paylocity_page |  |  |
| Rhode Island Foundation | Nonprofit | Providence, RI | html |  |  |
| Rhode Island Office of the Postsecondary Commissioner | Government | Warwick, RI | html |  |  |
| Rhode Island Office of the Postsecondary Commissioner (incl. former RIHEAA) | Nonprofit | Warwick, RI | html |  |  |
| Rhode Island Public Health Institute | Nonprofit | Providence, RI | html |  |  |
| Rhode Island Student Loan Authority | Government | Warwick, RI | html |  |  |
| Roger Williams Park Zoo (RI Zoological Society) | Nonprofit | Providence, RI | html |  |  |
| San Miguel School | K-12 | Providence, RI | html |  |  |
| Skills for Rhode Island's Future | Higher ed | Providence, RI | html |  |  |
| Town of Johnston | Government | Johnston, RI | civicplus |  |  |
| Town of Lincoln | Government | Lincoln, RI | html |  |  |
| Town of Middletown (RI) | Government | Middletown, RI | civicplus |  |  |
| Town of Swansea | Government | Swansea, MA | html |  |  |
| Town of Tiverton | Government | Tiverton, RI | civicplus |  |  |
| Town of Warren (RI) | Government | Warren, RI | html |  |  |
| Town of West Warwick | Government | West Warwick, RI | html |  |  |

## Covered through a shared board (SchoolSpring, AISNE, State/Commonwealth portals…)

| Employer | Sector | Covered by |
|---|---|---|
| Alma del Mar Charter School | K-12 | Covered by the regional SchoolSpring feed |
| Atlantis Charter School | K-12 | Covered by the regional SchoolSpring feed |
| Attleboro Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Barrington Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Beacon Charter Schools (Founders Academy at Beacon) | K-12 | Covered by the regional SchoolSpring feed |
| Bellingham Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Berkley Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Bishop Hendricken High School | K-12 | Covered by the regional SchoolSpring feed |
| Blackstone Valley Prep (SchoolSpring) | K-12 | Covered by the regional SchoolSpring feed |
| Blackstone-Millville Regional School District | K-12 | Covered by the regional SchoolSpring feed |
| Bridgewater-Raynham Regional School District | K-12 | Covered by the regional SchoolSpring feed |
| Bristol Warren Regional School District | K-12 | Covered by the regional SchoolSpring feed |
| Bristol-Plymouth Regional Technical School | K-12 | Covered by the regional SchoolSpring feed |
| Burrillville School Department | K-12 | Covered by the regional SchoolSpring feed |
| Central Falls School District | K-12 | Covered by the regional SchoolSpring feed |
| Charette Charter School | K-12 | Covered by the regional SchoolSpring feed |
| Coventry Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Cranston Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Cumberland School Department | K-12 | Covered by the regional SchoolSpring feed |
| Dartmouth Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Dighton-Rehoboth Regional School District | K-12 | Covered by the regional SchoolSpring feed |
| Diman Regional Vocational Technical High School | K-12 | Covered by the regional SchoolSpring feed |
| Diocese of Fall River Catholic Schools | K-12 | Covered by the regional SchoolSpring feed |
| Diocese of Providence Catholic Schools | K-12 | Covered by the regional SchoolSpring feed |
| East Greenwich Schools | K-12 | Covered by the regional SchoolSpring feed |
| East Providence School Department | K-12 | Covered by the regional SchoolSpring feed |
| Easton Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Exeter-West Greenwich Regional School District | K-12 | Covered by the regional SchoolSpring feed |
| Fall River Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Foster-Glocester Regional Schools | K-12 | Covered by the regional SchoolSpring feed |
| Foxborough Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Foxborough Regional Charter School | K-12 | Covered by the regional SchoolSpring feed |
| Franklin Public Schools (MA) | K-12 | Covered by the regional SchoolSpring feed |
| Freetown-Lakeville Regional School District | K-12 | Covered by the regional SchoolSpring feed |
| Governor's Workforce Board RI / netWORKri (RI Department of Labor and Training) | Government | Covered by the State of Rhode Island Workday site (all agencies) |
| Highlander Charter School | K-12 | Covered by the regional SchoolSpring feed |
| Jamestown School Department | K-12 | Covered by the regional SchoolSpring feed |
| Johnston Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| King Philip Regional School District | K-12 | Covered by the regional SchoolSpring feed |
| Kingston Hill Academy | K-12 | Covered by the regional SchoolSpring feed |
| La Salle Academy | K-12 | Covered by the regional SchoolSpring feed |
| Lincoln Public Schools (RI) | K-12 | Covered by the regional SchoolSpring feed |
| Lincoln School | K-12 | Covered by the AISNE independent-school board |
| Mansfield Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Massachusetts Department of Elementary and Secondary Education (DESE) | Government | Shares a careers board with another registry entry |
| Meeting Street (SchoolSpring mirror) | K-12 | Covered by the regional SchoolSpring feed |
| Middletown Public Schools (RI) | K-12 | Covered by the regional SchoolSpring feed |
| Moses Brown School (SchoolSpring) | K-12 | Covered by the regional SchoolSpring feed |
| Moses Brown School (own site) | K-12 | Covered by the AISNE independent-school board |
| Mount Saint Charles Academy | K-12 | Covered by the regional SchoolSpring feed |
| New Bedford Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Newport Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Norfolk County Agricultural High School | K-12 | Covered by the regional SchoolSpring feed |
| North Attleborough Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| North Kingstown School Department | K-12 | Covered by the regional SchoolSpring feed |
| North Providence Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| North Smithfield School Department | K-12 | Covered by the regional SchoolSpring feed |
| Norton Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Nuestro Mundo Public Charter School | K-12 | Covered by the regional SchoolSpring feed |
| Ocean State Academy Schools | K-12 | Covered by the regional SchoolSpring feed |
| Onward We Learn (formerly The College Crusade of Rhode Island) | Nonprofit | Shares a careers board with another registry entry |
| Paul Cuffee School | K-12 | Covered by the regional SchoolSpring feed |
| Pawtucket School Department | K-12 | Covered by the regional SchoolSpring feed |
| Plainville Public Schools (MA) | K-12 | Covered by the regional SchoolSpring feed |
| Portsmouth School Department (RI) | K-12 | Covered by the regional SchoolSpring feed |
| Providence Preparatory Charter School | K-12 | Covered by the regional SchoolSpring feed |
| Providence Public School District | K-12 | Covered by the regional SchoolSpring feed |
| Rhode Island Department of Education (RIDE) - SchoolSpring | Government | Covered by the regional SchoolSpring feed |
| Rhode Island Department of State (Secretary of State) | Government | Covered by the State of Rhode Island Workday site (all agencies) |
| Rhode Island Housing | Government | Shares a careers board with another registry entry |
| Rhode Island Judiciary | Government | Covered by the State of Rhode Island Workday site (all agencies) |
| Rhode Island Nurses Institute Middle College | K-12 | Covered by the regional SchoolSpring feed |
| Rhode Island Office of the General Treasurer | Government | Covered by the State of Rhode Island Workday site (all agencies) |
| Rhode Island School for the Deaf | K-12 | Covered by the regional SchoolSpring feed |
| Rocky Hill Country Day School | K-12 | Covered by the AISNE independent-school board |
| Scituate School Department (RI) | K-12 | Covered by the regional SchoolSpring feed |
| Seekonk Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Segue Institute for Learning | K-12 | Covered by the regional SchoolSpring feed |
| Smithfield Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Somerset Berkley Regional / Somerset Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| South Kingstown Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| St. George's School | K-12 | Covered by the AISNE independent-school board |
| Swansea Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Taunton Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| The Bradley Schools | K-12 | Covered by the regional SchoolSpring feed |
| The Gordon School | K-12 | Covered by the AISNE independent-school board |
| The Learning Community Charter School | K-12 | Covered by the regional SchoolSpring feed |
| The Met School (Metropolitan Regional Career & Technical Center) - SchoolSpring | K-12 | Covered by the regional SchoolSpring feed |
| The Pennfield School (SchoolSpring) | K-12 | Covered by the regional SchoolSpring feed |
| The Prout School | K-12 | Covered by the regional SchoolSpring feed |
| The Sage School | K-12 | Covered by the AISNE independent-school board |
| The Wheeler School | K-12 | Covered by the AISNE independent-school board |
| The Wolf School | K-12 | Covered by the regional SchoolSpring feed |
| Tiverton Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Tri-County Regional Vocational Technical High School | K-12 | Covered by the regional SchoolSpring feed |
| Trinity Academy for the Performing Arts | K-12 | Covered by the regional SchoolSpring feed |
| Warwick Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| West Warwick Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Westport Community Schools | K-12 | Covered by the regional SchoolSpring feed |
| William M. Davies Jr. Career and Technical High School | K-12 | Covered by the regional SchoolSpring feed |
| Woonsocket Education Department | K-12 | Covered by the regional SchoolSpring feed |
| Wrentham Public Schools | K-12 | Covered by the regional SchoolSpring feed |
| Year Up United | Nonprofit | Shares a careers board with another registry entry |

## Not monitored (reason given)

| Employer | Sector | Reason |
|---|---|---|
| AccessPoint RI | Nonprofit | No machine-readable careers source found |
| Amenity Aid | Nonprofit | No machine-readable careers source found |
| Amos House | Nonprofit | No machine-readable careers source (e.g. Indeed-only or email-only) |
| Barrington Christian Academy | K-12 | No machine-readable careers source found |
| Big Picture Learning | Nonprofit | Careers page blocked by bot protection or has no listings structure; not monitored |
| Bishop Feehan High School | K-12 | No machine-readable careers source found |
| Boys & Girls Clubs of Providence | Nonprofit | No machine-readable careers source found |
| Breakthrough Providence | Nonprofit | No machine-readable careers source (e.g. Indeed-only or email-only) |
| Bristol Community College | Higher ed | Interview Exchange blocks automated access (HTTP 403 firewall); not bypassed |
| Building Futures RI | Nonprofit | No machine-readable careers source found |
| CharterCARE Health of Rhode Island (Roger Williams Medical Center, Our Lady of Fatima Hospital) | Healthcare admin | No machine-readable careers source found |
| City of Pawtucket | Government | No machine-readable careers source (e.g. Indeed-only or email-only) |
| City of Woonsocket | Government | No machine-readable careers source found |
| CollegeBound Saver (RI 529 plan) | Government | No machine-readable careers source (e.g. Indeed-only or email-only) |
| Community Care Alliance | Healthcare admin | No machine-readable careers source found |
| Cranston Housing Authority | Government | No machine-readable careers source found |
| Dean College | Higher ed | Interview Exchange blocks automated access (HTTP 403 firewall); not bypassed |
| Delta Dental of Rhode Island | Healthcare admin | No machine-readable careers source found |
| Family Service of Rhode Island | Nonprofit | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| Greater New Bedford Community Health Center | Healthcare admin | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| HealthFirst Family Care Center | Healthcare admin | No machine-readable careers source found |
| Housing Network of Rhode Island | Nonprofit | No machine-readable careers source found |
| Jewish Alliance of Greater Rhode Island | Nonprofit | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| Jewish Collaborative Services | Nonprofit | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| Junior Achievement of Rhode Island | Nonprofit | No machine-readable careers source found |
| Junior Achievement of Southern New England / Rhode Island | Nonprofit | No machine-readable careers source found |
| Lincoln Tech (Lincoln RI campus) | Higher ed | ADP MyJobs listing endpoint not publicly documented; not monitored |
| MassHire Bristol Workforce Board | Government | No machine-readable careers source found |
| MassHire Greater Brockton Workforce Board / Career Center | Government | No machine-readable careers source found |
| Massasoit Community College | Higher ed | Interview Exchange blocks automated access (HTTP 403 firewall); not bypassed |
| Mental Health Association of RI | Nonprofit | No machine-readable careers source found |
| Motoring Technical Training Institute | Higher ed | No machine-readable careers source (e.g. Indeed-only or email-only) |
| NAIS Career Center | K-12 | No machine-readable careers source (e.g. Indeed-only or email-only) |
| NAMI Rhode Island | Nonprofit | No machine-readable careers source found |
| NeighborWorks Blackstone River Valley | Nonprofit | No machine-readable careers source found |
| Neighborhood Health Plan of Rhode Island | Healthcare admin | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| New England Institute of Technology | Higher ed | No machine-readable careers source found |
| PACE Organization of Rhode Island | Healthcare admin | No machine-readable careers source found |
| Paul Mitchell The School Rhode Island | Higher ed | No machine-readable careers source found |
| Pawtucket / East Providence / Warwick / Woonsocket / Taunton Housing Authorities | Government | No machine-readable careers source found |
| Progreso Latino | Nonprofit | No machine-readable careers source (e.g. Indeed-only or email-only) |
| Providence Public Library | Nonprofit | No machine-readable careers source found |
| Providence Water (Providence Water Supply Board) | Government | No machine-readable careers source found |
| Quonset Development Corporation | Government | No machine-readable careers source found |
| Rhode Island Free Clinic | Healthcare admin | No machine-readable careers source found |
| Rhode Island General Assembly / Joint Committee on Legislative Services | Government | No machine-readable careers source found |
| Rhode Island Parent Information Network (RIPIN) | Nonprofit | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| Rhode Island Quality Institute | Healthcare admin | No machine-readable careers source found |
| Rhode Island Student Loan Authority (RISLA) | Government | No machine-readable careers source found |
| Seven Hills Rhode Island | Nonprofit | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| Sojourner House | Nonprofit | No machine-readable careers source found |
| St. Mary Academy - Bay View | K-12 | No machine-readable careers source found |
| The Arc of Bristol County | Nonprofit | No machine-readable careers source found |
| The Fogarty Center | Nonprofit | No machine-readable careers source (e.g. Indeed-only or email-only) |
| The Met School (Metropolitan Regional Career & Technical Center) | K-12 | Not monitored |
| The Steel Yard | Nonprofit | No machine-readable careers source found |
| Thrive Behavioral Health | Healthcare admin | Paycom career pages need a per-visit session token; not used. Check the careers page or set up the employer's own job alerts |
| Thundermist Health Center | Healthcare admin | Dayforce job search API refuses automated clients (HTTP 403); not bypassed |
| Tides Family Services | Nonprofit | No machine-readable careers source found |
| Times2 Academy | K-12 | No machine-readable careers source found |
| Town of Barrington | Government | AppOne portal not machine-readable; not monitored |
| Town of Coventry / Scituate / Glocester / Jamestown / Easton / Dighton / Freetown / Bellingham | Government | No machine-readable careers source found |
| Town of Little Compton | Government | Posts only on the GovernmentJobs.com job board, whose robots.txt disallows automated access; covered partly via Google Jobs providers |
| Town of Rehoboth | Government | No machine-readable careers source found |
| Town of Smithfield | Government | No machine-readable careers source found |
| USAJOBS (federal: Providence VA Medical Center, NUWC Newport, SSA, IRS, etc.) | Government | No machine-readable careers source found |
| VNHH (Visiting Nurse Home & Hospice) | Healthcare admin | No machine-readable careers source found |
| Village Green Virtual Charter / RISE Prep / Blackstone Academy | K-12 | No machine-readable careers source found |
| Westbay Community Action | Nonprofit | No machine-readable careers source (e.g. Indeed-only or email-only) |
| Workforce Solutions of Providence/Cranston | Government | No machine-readable careers source found |

## Known limitations

| Source | Status | Detail |
|---|---|---|
| Indeed, LinkedIn, Glassdoor, ZipRecruiter, SimplyHired | Indirect only | No public search API and their terms forbid automated access. Their listings are reached through Google Jobs (JSearch or SerpApi key), Adzuna and Jooble, which index them. Without those keys these boards are not covered. |
| Idealist, Handshake | Not monitored | Idealist's terms ban automated access (an API key can be requested from Idealist); Handshake is login-only. Use their own saved-search email alerts. |
| EmployRI, MassHire JobQuest | Via CareerOneStop | Both block automated clients. Their postings flow into the National Labor Exchange, available through the free CareerOneStop API (key requires approval). |
| NASFAA, NACAC and NAIS career centres | Not monitored | Protected by bot challenges; not bypassed. Their free email job alerts are the alternative. EASFAA's financial aid board is monitored instead. |
| Interview Exchange (Bristol CC, Massasoit, Dean, Salve Regina, Roger Williams) | Partial | The platform's firewall refuses automated requests. Salve Regina and Roger Williams are covered through the Chronicle of Higher Education board; Bristol CC, Massasoit and Dean only when their jobs appear on aggregators. |
| Paycom and Dayforce employers (Family Service RI, Thrive, NHPRI, RIPIN, Thundermist and others) | Not monitored | These career sites need per-visit session tokens or refuse automated requests. They appear only via aggregators. |
| Sites behind Cloudflare/Akamai challenges | Not monitored directly | e.g. Moses Brown, Wheeler, Lincoln School, ride.ri.gov, mass.gov, several town halls and nonprofits. K-12 roles at these schools are usually also posted on SchoolSpring or AISNE, which are monitored. |
| GovernmentJobs.com job board | Agency feeds only | The site's robots.txt disallows general crawlers, so only the published per-agency RSS feeds (one request per agency per day) are read; posting pages are not crawled. |
| Workday career sites | Monitored, with fallback | Some networks receive a temporary 'Security Check' (HTTP 429) from Workday; the adapter then uses the public sitemap and retries on the next run. |


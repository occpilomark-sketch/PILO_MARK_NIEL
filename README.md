## My system: <SubastaLumina – Charity Online Auction>

**Developer:** <Mark Niel Pilo> (<BSIT-3A>)

### The problem in my own words
The LCC alumni association holds a yearly charity auction where only people physically present in the room can participate and place bids. Because of this, many interested people cannot join the auction, and donated items may be sold at lower prices than their actual value. SubastaLumina will solve this problem by providing an online auction platform where people can view items and place bids from anywhere for several days.

### Roles
| Role | What they can do |
| --- | --- |
| <Auction Admin> |Log in, add, view, edit, and delete auction items, manage bids, and declare winners after the auction closes.|
| <Bidder> | Register or log in, view and search auction items, place bids, view personal bid history, and check auction winners.|

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| <Auction Items> | tem_id, item_name, description, starting_price, current_highest_bid, closing_time, donor_id, status|
| <Bids> | bid_id, item_id, bidder_id, bid_amount, bid_time |
| <users> |user_id, full_name, email, password, role  |
| <winners> |winner_id, item_id, bidder_id, winning_bid, declared_at |
# JollyRx Vault — Form Spec (Graphify N1/N6)

App: `JollyRx_Vault` (Zoho Creator). Two forms: **Plants** (internal vault) and **RFQ_Inquiries** (inbound buyers).

## Form 1: Plants (internal, confidential)

| Field | Type | Visibility | Notes |
|-------|------|-----------|-------|
| Real Plant Name | Single line | 🔒 Confidential | never exposed |
| Factory Address | Multi-line | 🔒 Confidential | never exposed |
| License No | Single line | 🔒 Confidential | never exposed |
| State | Dropdown | Internal | needed for node ID (BD/GJ/MH/…) |
| Masked Node ID | Single line, auto-computed | Public | NODE-<state>-<seq>; immutable after creation |
| Molecule | Dropdown | Public | e.g. Paracetamol, Amoxicillin, Ceftriaxone |
| Dosage Form | Dropdown | Public | Tablet / Capsule / Injectable / Syrup |
| Certification | Dropdown | Public | WHO-GMP / Schedule M |
| MOQ | Number | Public | e.g. 100000 |

Workflow on Add/Edit: compute `Masked_Node_ID` only when empty (see DELUGE_NODE_ID.txt). Manual edits to Node ID: disallow (immutable).

## Form 2: RFQ_Inquiries (inbound)

| Field | Type | Notes |
|-------|------|-------|
| Buyer_Name | Single line | from API |
| Email | Single line | validated server-side |
| Target_Qty | Number | must be > 0 |
| Node_ID | Lookup → Plants | store the record ID (key = Node ID) |
| Status | Dropdown | New / Contacted / Closed |
| Created_Time | Auto | for idempotency window |

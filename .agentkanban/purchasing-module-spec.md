# Feature Specification: Purchasing & Inventory Module (Next.js)

## 1. Overview
This document outlines the architecture, UI structure, and data schema for the **Purchasing** module built with **Next.js (App Router)**. It enables users to monitor multi-branch stock levels, organize items into two-tier hierarchies (**Categories** and **Sub-categories**), register products, and manage **Branch Delivery Options**.

---

## 2. Navigation & Next.js App Router Structure

* **Sidebar Item:** `Purchasing`
* **Icon Suggestion:** `ShoppingCart` or `Package` (from `lucide-react`)
* **Suggested Route Structure:**
  ```text
  app/
  └── (dashboard)/
      └── purchasing/
          ├── page.tsx                  # Main Stocks Inventory & Monitoring View
          ├── loading.tsx               # Suspense skeleton loader
          ├── actions.ts                # Server Actions (Categories, Sub-categories, Products, Deliveries)
          └── _components/
              ├── inventory-table.tsx   # Filterable data table
              ├── category-modal.tsx    # Create Category & Sub-category modal
              ├── product-modal.tsx     # Input Product under Category/Sub-category
              └── delivery-modal.tsx    # Branch Delivery Option & Transfer modal
  ```

---

## 3. Core Modules & Functional Structure

### 3.1 Stocks Inventory and Monitoring (`page.tsx`)
The main workspace displaying real-time inventory metrics and product lists.

* **Summary KPI Cards:**
  * Total Products
  * Categories & Sub-categories Count
  * Low Stock Alerts
  * Pending Branch Deliveries
* **Filter & Search Controls:**
  * Search by Product Name or SKU.
  * Cascading Filter: Filter by **Category**, then dynamically filter by **Sub-category**.
  * Filter by **Branch / Location** and **Stock Status** (`In Stock`, `Low Stock`, `Out of Stock`).
* **Primary Action Buttons:**
  * `+ Add Category / Sub-category`
  * `+ Add Product`
  * `Branch Delivery`

---

### 3.2 Category & Sub-category Management
Allows users to organize inventory into a parent-child hierarchy (`Category` -> `Sub-category`).

* **Trigger:** `+ Add Category` button on the dashboard (or inline `+` buttons inside the Add Product modal).
* **UI Component:** Modal / Dialog (`category-modal.tsx`) with a toggle or tab for **Main Category** vs. **Sub-category**.

#### A. Create Main Category
* `Category Name` *(Text, Required, Unique)* — e.g., *Electronics*, *Beverages*.
* `Category Code / Prefix` *(Text, Optional)* — e.g., `ELEC`, `BEV`.
* `Description` *(Textarea, Optional)*.

#### B. Create Sub-category
* `Parent Category` *(Select Dropdown, Required)* — Choose an existing active Main Category (e.g., *Electronics*).
* `Sub-category Name` *(Text, Required, Unique under parent)* — e.g., *Laptops*, *Cables & Adapters*.
* `Sub-category Code` *(Text, Optional)* — e.g., `LAP`, `CAB`.
* `Description` *(Textarea, Optional)*.

---

### 3.3 Product Management (Input Products Under Category & Sub-category)
Allows users to input products mapped to both a primary category and a specific sub-category.

* **Trigger:** `+ Add Product` button.
* **UI Component:** Modal / Slide-over Form (`product-modal.tsx`).
* **Input Fields:**
  * `Category` *(Select Dropdown, Required)* — Selecting a category dynamically filters the Sub-category dropdown below.
  * `Sub-category` *(Select Dropdown, Required)* — Filtered based on the selected Category (includes a quick `+ New Sub-category` trigger).
  * `Product Name` *(Text, Required)*.
  * `SKU / Item Code` *(Text, Required, Unique)* — Auto-suggested format: `{CAT}-{SUB}-{001}` (e.g., `ELEC-LAP-001`).
  * `Initial Stock Quantity` *(Number, Required, Min: 0)*.
  * `Unit of Measure (UoM)` *(Select, Required)* — `pcs`, `boxes`, `kg`, `liters`, `reams`.
  * `Reorder Level` *(Number, Required)* — Threshold for low-stock warnings.
  * `Unit Cost` *(Currency/Number, Optional)*.
  * `Assigned Branch / Warehouse` *(Select, Default: Main Warehouse)*.

---

### 3.4 Delivery Option for Branches
Allows users to dispatch purchased or stocked items from the Main Warehouse (or supplier) to specific company branches.

* **Trigger:** `Branch Delivery` button on the toolbar or `Deliver to Branch` row action on a specific product.
* **UI Component:** Modal / Drawer (`delivery-modal.tsx`).
* **Input Fields:**
  * `Destination Branch` *(Select Dropdown, Required)* — e.g., *Makati Branch*, *Quezon City Branch*, *Cebu Branch*.
  * `Delivery Method / Option` *(Radio / Select, Required)*:
    * **Company Fleet / In-House Driver** (Internal transport)
    * **Third-Party Courier** (e.g., Lalamove, GrabExpress, J&T, LBC)
    * **Branch Pick-up** (Branch staff picks up from main storage)
    * **Direct Supplier Drop-ship** (Supplier delivers straight to the branch)
  * `Courier / Driver Details` *(Text, Conditional)* — Driver name, plate number, or tracking link.
  * `Items to Deliver` *(Multi-row Product Selector)*:
    * Select Product -> Shows available stock -> Input `Quantity to Deliver` (validated against available stock).
  * `Scheduled Delivery Date` *(Date Picker, Required)*.
  * `Delivery Status` *(Select, Default: `Pending`)* — `Pending`, `In Transit`, `Delivered`, `Cancelled`.
  * `Delivery Notes` *(Textarea, Optional)*.
* **Behavior on Save:**
  * Creates a Delivery Dispatch record.
  * Deducts stock from the source warehouse once marked `In Transit` or `Delivered` (or reserves stock while `Pending`).

---

## 4. Data Structure (TypeScript / Prisma-Ready Models)

```typescript
// types/purchasing.ts

export interface Category {
  id: string;
  name: string;
  code?: string;
  description?: string;
  subCategories: SubCategory[];
  createdAt: Date;
}

export interface SubCategory {
  id: string;
  categoryId: string;
  name: string;
  code?: string;
  description?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  subCategoryId: string;
  quantity: number;
  unit: string;
  reorderLevel: number;
  unitCost?: number;
  branchId: string;
  updatedAt: Date;
}

export type DeliveryMethod = 
  | 'IN_HOUSE_FLEET' 
  | 'THIRD_PARTY_COURIER' 
  | 'BRANCH_PICKUP' 
  | 'DIRECT_SUPPLIER';

export type DeliveryStatus = 
  | 'PENDING' 
  | 'IN_TRANSIT' 
  | 'DELIVERED' 
  | 'CANCELLED';

export interface BranchDelivery {
  id: string;
  destinationBranchId: string;
  deliveryMethod: DeliveryMethod;
  courierDetails?: string;
  scheduledDate: Date;
  status: DeliveryStatus;
  items: {
    productId: string;
    quantity: number;
  }[];
  notes?: string;
  createdAt: Date;
}
```

---

## 5. User Flow Summary
1. **Navigate:** User clicks **Purchasing** in the Next.js sidebar (`/purchasing`).
2. **Organize:** User clicks **+ Add Category**, creates a Main Category (e.g., *Office Equipment*), then switches to **Sub-category** to add *Printers* under *Office Equipment*.
3. **Stock Entry:** User clicks **+ Add Product**, selects *Office Equipment* -> *Printers*, enters product details and initial stock, and saves via Next.js Server Action.
4. **Branch Dispatch:** User clicks **Branch Delivery**, selects the destination branch, chooses a delivery option (e.g., *Third-Party Courier* or *Company Fleet*), adds the printers and quantity, and schedules the delivery.

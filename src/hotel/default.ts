// Public sample hotel: 40 rooms on four floors.
import type { Profile } from "./profile";
const floor = "01 SUP KNG|02 SUP TWN|03 SUP KNG|04 SUP TWN|05 DLX KNG|06 DLX TWN|07 DLX KNG|08 DLX TWN|09 FAM KNG|10 STE TWN";
const HOTEL: Profile = {
  id: "sample", name: "Hotel Latihan Surabaya", floors: { "05": floor, "06": floor, "07": floor, "08": floor },
  types: [{ code: "SUP", name: "Superior", cat: "STD", max: 2, price: 600000 }, { code: "DLX", name: "Deluxe", cat: "STD", max: 2, price: 750000 }, { code: "FAM", name: "Family", cat: "FAM", max: 4, price: 1100000 }, { code: "STE", name: "Suite", cat: "STE", max: 3, price: 1800000 }],
  outlets: [{ code: "REST", name: "Main Restaurant", kind: "FB", tables: 12 }, { code: "BAR", name: "Lobby Bar", kind: "FB", tables: 8 }, { code: "RMSV", name: "Room Service", kind: "FB", tables: 6 }, { code: "LNDR", name: "Guest Laundry", kind: "Retail", tables: 1 }],
  kitchens: [{ code: "HOT", name: "Hot Kitchen", printer: "KITCHEN-HOT" }, { code: "BARK", name: "Bar", printer: "BAR-SLIP" }],
  menu: [
    { code: "M001", name: "Nasi Goreng", cat: "Food", outlet: "REST", price: 65000, kitchen: "HOT", recipe: [{ p: "F003", q: 0.2 }, { p: "F004", q: 0.06 }, { p: "F002", q: 0.1 }] }, { code: "M002", name: "Beef Steak", cat: "Food", outlet: "REST", price: 185000, kitchen: "HOT", recipe: [{ p: "F001", q: 0.2 }] },
    { code: "M003", name: "Soto Ayam", cat: "Food", outlet: "REST", price: 55000, kitchen: "HOT", recipe: [{ p: "F002", q: 0.15 }, { p: "F004", q: 0.05 }] }, { code: "M004", name: "Breakfast Buffet", cat: "Food", outlet: "REST", price: 125000, kitchen: "HOT", recipe: [{ p: "F004", q: 0.1 }, { p: "F005", q: 0.2 }] },
    { code: "D001", name: "Mineral Water", cat: "Beverage", outlet: "*", price: 20000, kitchen: "BARK", recipe: [{ p: "B001", q: 1 }] }, { code: "D002", name: "Cappuccino", cat: "Beverage", outlet: "*", price: 45000, kitchen: "BARK", recipe: [{ p: "B002", q: 0.018 }, { p: "F005", q: 0.15 }] }, { code: "D003", name: "Orange Juice", cat: "Beverage", outlet: "*", price: 40000, kitchen: "BARK", recipe: [{ p: "B003", q: 0.25 }] },
    { code: "S001", name: "Club Sandwich", cat: "Food", outlet: "*", price: 70000, kitchen: "HOT", recipe: [{ p: "F002", q: 0.12 }, { p: "F004", q: 0.05 }] }, { code: "L001", name: "Laundry Shirt", cat: "Laundry", outlet: "LNDR", price: 25000, kitchen: "" }, { code: "L002", name: "Laundry Trousers", cat: "Laundry", outlet: "LNDR", price: 30000, kitchen: "" }],
  venues: [["Meeting A", "Meeting Room A", "MEET", 60, 50, 5000000], ["Meeting B", "Meeting Room B", "MEET", 45, 35, 4000000], ["Ballroom", "Grand Ballroom", "BALL", 400, 500, 18000000]],
};
export default HOTEL;

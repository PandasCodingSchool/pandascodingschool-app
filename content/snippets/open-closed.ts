interface Discount {
  apply(total: number): number;
}

const noDiscount: Discount = { apply: (total) => total };
const festiveSale: Discount = { apply: (total) => total * 0.8 };

// Add a new discount without editing checkout
function checkout(total: number, discount: Discount) {
  return discount.apply(total);
}

console.log(checkout(1000, noDiscount));
console.log(checkout(1000, festiveSale));

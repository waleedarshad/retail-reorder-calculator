import ReorderCalculator from "./reorder-calculator";

export default function Home() {
  return (
    <main className="page">
      <header>
        <h1>Retail Reorder Quantity Calculator</h1>
        <p className="muted">
          How many more units of one product should we order, given what we expect to sell, what
          we can sell today and what is already on the way?
        </p>
      </header>
      <ReorderCalculator />
    </main>
  );
}

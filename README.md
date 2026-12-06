# Cloud Solution Approval

Cloud Solution Approval is a standalone framework for reviewing and approving cloud solutions proposed by vendors.

A vendor submits a set of solution elements:

- **Cloud components** with their versions
- **Code repository**
- **Environments**
- **Team roles** required to build and run the solution

The system shows which elements are already approved and which still need approval, then guides everyone through the approval process.

A solution can be at one of three stages: **POC**, **MVP**, or **Production**.

## Tech Stack

- [Next.js](https://nextjs.org/)
- TypeScript

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

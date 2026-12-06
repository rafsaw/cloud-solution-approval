import { describe, expect, it } from "vitest";
import { asClass, asFunction, asValue, createDiContainer } from "./container";

type Cradle = { greeting: string; greeter: Greeter; shout: () => string };

class Greeter {
  private readonly greeting: string;

  // PROXY injection: the constructor receives the cradle.
  constructor({ greeting }: { greeting: string }) {
    this.greeting = greeting;
  }

  greet(name: string): string {
    return `${this.greeting}, ${name}`;
  }
}

describe("createDiContainer", () => {
  it("injects dependencies from the cradle (PROXY mode)", () => {
    const container = createDiContainer<Cradle>();
    container.register({
      greeting: asValue("Hello"),
      greeter: asClass(Greeter).scoped(),
      shout: asFunction(({ greeting }: { greeting: string }) => () => greeting.toUpperCase()),
    });

    expect(container.createScope().cradle.greeter.greet("Atlas Ledger")).toBe("Hello, Atlas Ledger");
    expect(container.cradle.shout()).toBe("HELLO");
  });

  it("is strict: a singleton may not depend on a scoped registration", () => {
    const container = createDiContainer<Cradle>();
    container.register({
      greeting: asFunction(() => "Hello").scoped(),
      greeter: asClass(Greeter).singleton(),
    });

    expect(() => container.cradle.greeter).toThrow(/lifetime/i);
  });
});

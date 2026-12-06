import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

describe("Table", () => {
  it("renders an accessible table inside a scroll container, with slots and extra classes", () => {
    render(
      <Table className="t-table">
        <TableCaption className="t-caption">Solution elements</TableCaption>
        <TableHeader className="t-header">
          <TableRow className="t-head-row">
            <TableHead className="t-head">Element</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="t-body">
          <TableRow>
            <TableCell className="t-cell">Managed PostgreSQL</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter className="t-footer">
          <TableRow>
            <TableCell>1 element</TableCell>
          </TableRow>
        </TableFooter>
      </Table>,
    );

    const table = screen.getByRole("table", { name: "Solution elements" });
    expect(table.dataset.slot).toBe("table");
    expect(table.className).toContain("t-table");
    expect(table.parentElement?.dataset.slot).toBe("table-container");

    const header = screen.getByRole("columnheader", { name: "Element" });
    expect(header.dataset.slot).toBe("table-head");
    expect(header.className).toContain("t-head");
    expect(screen.getByRole("cell", { name: "Managed PostgreSQL" }).className).toContain("t-cell");
    expect(screen.getByText("Solution elements").className).toContain("t-caption");

    const [thead, tbody, tfoot] = within(table).getAllByRole("rowgroup");
    expect(thead?.dataset.slot).toBe("table-header");
    expect(thead?.className).toContain("t-header");
    expect(tbody?.dataset.slot).toBe("table-body");
    expect(tbody?.className).toContain("t-body");
    expect(tfoot?.dataset.slot).toBe("table-footer");
    expect(tfoot?.className).toContain("t-footer");
    expect(within(table).getAllByRole("row")[0]?.className).toContain("t-head-row");
  });
});

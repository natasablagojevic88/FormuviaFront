import { NO_ERRORS_SCHEMA } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { SearchSelect } from "./search-select";

describe("SearchSelect", () => {
  function create() {
    TestBed.configureTestingModule({ declarations: [SearchSelect], schemas: [NO_ERRORS_SCHEMA] })
      .overrideComponent(SearchSelect, { set: { template: "" } });
    const fixture = TestBed.createComponent(SearchSelect);
    fixture.componentRef.setInput("options", [
      { value: "p1", label: "Alfa" },
      { value: "p2", label: "" },
    ]);
    return fixture.componentInstance;
  }

  it("shows the value of a record without a name, also when it is chosen", () => {
    const select = create();
    expect(select.shown().map((option) => select.labelOf(option))).toEqual(["Alfa", "p2"]);
    select.writeValue("p2");
    expect(select.selectedLabel()).toBe("p2");
    select.writeValue("p1");
    expect(select.selectedLabel()).toBe("Alfa");
  });

  it("finds such a record by its value", () => {
    const select = create();
    select.query.set("p2");
    expect(select.filtered().map((option) => option.value)).toEqual(["p2"]);
  });

  it("shows nothing while nothing is chosen", () => {
    expect(create().selectedLabel()).toBe("");
  });
});

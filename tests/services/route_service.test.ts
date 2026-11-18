import { RouteService } from "../../src/services/route_service";

describe("services/route_service", () => {
  it("sets a non http-only csrf cookie with a Mongo-compatible id", async () => {
    const ctx = { cookies: { set: jest.fn() } };

    await RouteService.setCsrfToken(ctx);

    expect(ctx.cookies.set).toHaveBeenCalledTimes(1);
    const [name, value, options] = ctx.cookies.set.mock.calls[0];
    expect(name).toBe("csrfToken");
    expect(value).toMatch(/^[0-9a-f]{24}$/);
    expect(options).toEqual({ httpOnly: false });
  });
});

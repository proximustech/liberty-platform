jest.mock("../../src/services/authorizer_casbin_mongo", () => ({
  AuthorizerCasbinMongo: class {},
}));

import { GlobalServices } from "../../src/services/global_services";

describe("services/global_services", () => {
  afterEach(() => {
    delete (GlobalServices as any).casbinAuthorizer;
    delete (GlobalServices as any).logger;
  });

  it("keeps the shared authorizer and logger as static slots", () => {
    const authorizer = { initialize: jest.fn() };
    const logger = { info: jest.fn() };

    expect(GlobalServices.casbinAuthorizer).toBeUndefined();
    expect(GlobalServices.logger).toBeUndefined();

    GlobalServices.casbinAuthorizer = authorizer as any;
    GlobalServices.logger = logger as any;

    expect(GlobalServices.casbinAuthorizer).toBe(authorizer);
    expect(GlobalServices.logger).toBe(logger);
  });
});

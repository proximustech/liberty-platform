const mockGetPluginDataOne = jest.fn();
const mockPluginOne = jest.fn(() => ({
  getPluginData: mockGetPluginDataOne,
}));

const mockGetPluginDataTwo = jest.fn();
const mockPluginTwo = jest.fn(() => ({
  getPluginData: mockGetPluginDataTwo,
}));

jest.mock(
  "virtual-dynamic-view-plugin-one",
  () => ({ __esModule: true, default: mockPluginOne }),
  { virtual: true },
);

jest.mock(
  "virtual-dynamic-view-plugin-two",
  () => ({ __esModule: true, default: mockPluginTwo }),
  { virtual: true },
);

import { DynamicViews } from "../../src/services/dynamic_views_service";

describe("services/dynamic_views_service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetPluginDataOne.mockResolvedValue("<span>one</span>");
    mockGetPluginDataTwo.mockResolvedValue("<span>two</span>");
  });

  it("does nothing when the route has no dynamic views", async () => {
    const viewVars = { sidebar: "<ul>" };

    await DynamicViews.addViewVarContent(
      {},
      "/home",
      "sidebar",
      viewVars,
      {},
    );

    expect(viewVars.sidebar).toBe("<ul>");
    expect(mockPluginOne).not.toHaveBeenCalled();
  });

  it("does nothing when the view variable has no plugins", async () => {
    const viewVars = { sidebar: "<ul>" };

    await DynamicViews.addViewVarContent(
      { "/home": { footer: ["virtual-dynamic-view-plugin-one"] } },
      "/home",
      "sidebar",
      viewVars,
      {},
    );

    expect(viewVars.sidebar).toBe("<ul>");
    expect(mockPluginOne).not.toHaveBeenCalled();
  });

  it("instantiates every plugin and appends its data to the view variable", async () => {
    const ctx = { user: "alice" };
    const viewVars = { sidebar: "<ul>" };

    await DynamicViews.addViewVarContent(
      {
        "/home": {
          sidebar: [
            "virtual-dynamic-view-plugin-one",
            "virtual-dynamic-view-plugin-two",
          ],
        },
      },
      "/home",
      "sidebar",
      viewVars,
      ctx,
    );

    expect(viewVars.sidebar).toBe(
      "<ul><span>one</span><span>two</span>",
    );
    expect(mockPluginOne).toHaveBeenCalledTimes(1);
    expect(mockPluginTwo).toHaveBeenCalledTimes(1);
    expect(mockGetPluginDataOne).toHaveBeenCalledWith(ctx, viewVars);
    expect(mockGetPluginDataTwo).toHaveBeenCalledWith(ctx, viewVars);
  });

  it("logs and keeps other view data when a plugin cannot be loaded", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const viewVars = { sidebar: "<ul>" };

    await expect(
      DynamicViews.addViewVarContent(
        { "/home": { sidebar: ["virtual-dynamic-view-plugin-missing"] } },
        "/home",
        "sidebar",
        viewVars,
        {},
      ),
    ).resolves.toBeUndefined();

    expect(consoleError).toHaveBeenCalled();
    expect(viewVars.sidebar).toBe("<ul>");

    consoleError.mockRestore();
  });

  it("logs and stops appending when a plugin throws", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    mockGetPluginDataOne.mockRejectedValue(new Error("plugin failed"));
    const viewVars = { sidebar: "<ul>" };

    await DynamicViews.addViewVarContent(
      { "/home": { sidebar: ["virtual-dynamic-view-plugin-one"] } },
      "/home",
      "sidebar",
      viewVars,
      {},
    );

    expect(consoleError).toHaveBeenCalledWith(new Error("plugin failed"));
    expect(viewVars.sidebar).toBe("<ul>");

    consoleError.mockRestore();
  });
});

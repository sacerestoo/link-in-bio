import { describe, expect, it, vi } from "vite-plus/test";
import { createCloudflareCustomHostnames } from "../custom-hostnames";

const endpoint =
  "https://api.cloudflare.com/client/v4/zones/zone/custom_hostnames";
const hostname = "me.example.com";
const activeResult = {
  id: "hostname-id",
  hostname,
  status: "active",
  ssl: { status: "active" },
};

const setup = (payload: unknown, status = 200) => {
  const onFetch = vi
    .fn<Parameters<typeof createCloudflareCustomHostnames>[1]>()
    .mockImplementation(() =>
      Promise.resolve(Response.json(payload, { status })),
    );
  const client = createCloudflareCustomHostnames(
    { zoneId: "zone", apiToken: "test-token" },
    onFetch,
  );
  return { client, onFetch };
};

describe("Cloudflare custom hostnames", () => {
  it("registers an HTTP-validated hostname without overriding the fallback origin", async () => {
    const { client, onFetch } = setup({ success: true, result: activeResult });
    await expect(client.register(hostname)).resolves.toMatchObject({
      activeAtCloudflare: true,
    });
    expect(onFetch).toHaveBeenCalledOnce();
    expect(onFetch).toHaveBeenCalledWith(
      endpoint,
      expect.objectContaining({
        method: "POST",
        redirect: "manual",
        headers: {
          Authorization: "Bearer test-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          hostname,
          ssl: {
            method: "http",
            type: "dv",
            settings: { min_tls_version: "1.2" },
          },
        }),
      }),
    );
  });

  it.each([
    ["active", "pending_validation", false],
    ["pending", "active", false],
    ["active", "active", true],
  ])(
    "checks hostname %s and SSL %s by ID",
    async (status, sslStatus, activeAtCloudflare) => {
      const { client, onFetch } = setup({
        success: true,
        result: { ...activeResult, status, ssl: { status: sslStatus } },
      });
      await expect(client.get("hostname-id")).resolves.toMatchObject({
        status,
        sslStatus,
        activeAtCloudflare,
      });
      expect(onFetch).toHaveBeenCalledWith(
        `${endpoint}/hostname-id`,
        expect.objectContaining({ method: "GET" }),
      );
    },
  );

  it("rechecks validation with the original SSL method and type", async () => {
    const { client, onFetch } = setup({ success: true, result: activeResult });
    await expect(client.refresh("hostname-id")).resolves.toMatchObject({
      activeAtCloudflare: true,
    });
    expect(onFetch).toHaveBeenCalledWith(
      `${endpoint}/hostname-id`,
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({
          ssl: {
            method: "http",
            type: "dv",
            settings: { min_tls_version: "1.2" },
          },
        }),
      }),
    );
  });

  it("does not adopt another hostname when registration fails", async () => {
    const { client, onFetch } = setup(
      { success: false, errors: [{ code: 1406, message: "must-not-leak" }] },
      400,
    );
    await expect(client.register(hostname)).rejects.toThrow(
      /^Cloudflare custom hostname request failed \(HTTP 400\)\.$/u,
    );
    expect(onFetch).toHaveBeenCalledOnce();
  });

  it("does not follow redirects that could forward the API token", async () => {
    const { client, onFetch } = setup(null, 302);
    await expect(client.findExact(hostname)).rejects.toThrow(
      "Cloudflare redirected",
    );
    expect(onFetch).toHaveBeenCalledOnce();
    expect(onFetch).toHaveBeenCalledWith(
      expect.stringContaining(endpoint),
      expect.objectContaining({ redirect: "manual" }),
    );
  });
});

describe("validating Cloudflare custom hostname identities", () => {
  it("uses an exact, read-only lookup and preserves the creation time", async () => {
    const createdAt = "2026-12-10T08:00:01Z";
    const { client, onFetch } = setup({
      success: true,
      result: [{ ...activeResult, created_at: createdAt }],
    });
    await expect(client.findExact(hostname)).resolves.toMatchObject({
      hostname,
      createdAt,
    });
    expect(onFetch).toHaveBeenCalledWith(
      `${endpoint}?hostname.exact=${hostname}&per_page=2`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("distinguishes a missing hostname from mismatched or ambiguous results", async () => {
    await expect(
      setup({ success: true, result: [] }).client.findExact(hostname),
    ).resolves.toBeUndefined();
    await expect(
      setup({ success: true, result: [activeResult] }).client.findExact(
        "other.example.com",
      ),
    ).rejects.toThrow("different custom hostname");
    await expect(
      setup({
        success: true,
        result: [activeResult, activeResult],
      }).client.findExact(hostname),
    ).rejects.toThrow("ambiguous hostname lookup");
  });

  it.each([".", "..", "with/slash", "with%2Fescape"])(
    "rejects unsafe zone and hostname IDs before sending a request (%s)",
    async (unsafeId) => {
      const { client, onFetch } = setup({
        success: true,
        result: activeResult,
      });
      expect(() =>
        createCloudflareCustomHostnames(
          { zoneId: unsafeId, apiToken: "test-token" },
          onFetch,
        ),
      ).toThrow("Invalid Cloudflare zone ID");
      await expect(client.get(unsafeId)).rejects.toThrow(
        "Invalid Cloudflare custom hostname ID",
      );
      await expect(client.refresh(unsafeId)).rejects.toThrow(
        "Invalid Cloudflare custom hostname ID",
      );
      await expect(client.remove(unsafeId)).rejects.toThrow(
        "Invalid Cloudflare custom hostname ID",
      );
      expect(onFetch).not.toHaveBeenCalled();
    },
  );

  it("rejects a successful response for the wrong hostname or record ID", async () => {
    const { client } = setup({ success: true, result: activeResult });
    await expect(client.register("other.example.com")).rejects.toThrow(
      "different custom hostname",
    );
    await expect(client.get("other-id")).rejects.toThrow(
      "different custom hostname",
    );
    await expect(client.refresh("other-id")).rejects.toThrow(
      "different custom hostname",
    );
  });
});

describe("removing Cloudflare custom hostnames", () => {
  it("removes the stored Cloudflare record by ID", async () => {
    const { client, onFetch } = setup({
      success: true,
      result: { id: "hostname-id" },
    });
    await expect(client.remove("hostname-id")).resolves.toBeUndefined();
    expect(onFetch).toHaveBeenCalledWith(
      `${endpoint}/hostname-id`,
      expect.objectContaining({ method: "DELETE" }),
    );
  });

  it("only treats the documented missing-hostname response as a successful deletion", async () => {
    const { client } = setup({ success: false, errors: [{ code: 1436 }] }, 404);
    await expect(client.remove("missing")).resolves.toBeUndefined();
    const other = setup({ success: false, errors: [{ code: 7003 }] }, 404);
    await expect(other.client.remove("missing")).rejects.toThrow("HTTP 404");
    await expect(client.get("missing")).rejects.toThrow("HTTP 404");
  });

  it("rejects malformed successful responses and hides transport exception details", async () => {
    const { client, onFetch } = setup({
      success: true,
      result: { status: "active" },
    });
    await expect(client.get("hostname-id")).rejects.toThrow(
      "invalid custom hostname",
    );
    onFetch.mockRejectedValue(new Error("must-not-leak"));
    await expect(client.get("hostname-id")).rejects.toThrow(
      /^Couldn't read the Cloudflare custom hostname response\.$/u,
    );
  });
});

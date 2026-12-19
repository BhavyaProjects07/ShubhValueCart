import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import addressReducer, { addAddress, updateAddress } from "../lib/features/address/addressSlice.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function loadPatchHandler(mockDeps) {
  const original = fs.readFileSync(
    path.join(root, "app/api/address/[id]/route.js"),
    "utf8"
  );
  // Rewrite aliases to inline injected mocks via data URL module
  const mocked = original
    .replace(
      'import { getSession } from "@/lib/auth";',
      "const getSession = globalThis.__mockAddressDeps.getSession;"
    )
    .replace(
      'import { NextResponse } from "next/server";',
      "const NextResponse = { json: (body, init = {}) => ({ status: init.status || 200, json: async () => body }) };"
    )
    .replace(
      'import prisma from "@/lib/prisma";',
      "const prisma = globalThis.__mockAddressDeps.prisma;"
    );

  globalThis.__mockAddressDeps = mockDeps;
  const url = `data:text/javascript;base64,${Buffer.from(mocked).toString("base64")}#${Math.random()}`;
  const mod = await import(url);
  return mod.PATCH;
}

test("addressSlice updateAddress updates existing entry without snapping back", () => {
  const addr1 = { id: "a1", name: "Home", city: "Dholpur", zip: "328001", isDefault: true };
  const addr2 = { id: "a2", name: "Office", city: "Jaipur", zip: "302001", isDefault: false };

  let state = { list: [] };
  state = addressReducer(state, addAddress(addr2));
  state = addressReducer(state, addAddress(addr1));
  assert.equal(state.list.length, 2);
  assert.equal(state.list[0].id, "a1");

  const updated = { ...addr2, street: "MI Road 10", city: "Jaipur", zip: "302002" };
  state = addressReducer(state, updateAddress(updated));
  assert.equal(state.list.length, 2);
  assert.equal(state.list[1].street, "MI Road 10");
  assert.equal(state.list[1].zip, "302002");
});

test("PATCH /api/address/[id] enforces auth, ownership, validation, and updates fields", async () => {
  let updatedArgs = null;
  const prisma = {
    address: {
      findFirst: async ({ where }) =>
        where.id === "addr-1" && where.userId === "user-1"
          ? {
              id: "addr-1",
              userId: "user-1",
              name: "Old Name",
              email: "old@example.com",
              phone: "9999999999",
              street: "Old Street",
              city: "Dholpur",
              state: "Rajasthan",
              zip: "328001",
              country: "India",
              landmark: null,
            }
          : null,
      update: async (args) => {
        updatedArgs = args;
        return { id: args.where.id, ...args.data };
      },
    },
  };

  // Unauthenticated -> 401
  let PATCH = await loadPatchHandler({ getSession: async () => null, prisma });
  let res = await PATCH(
    { json: async () => ({ address: { street: "S", city: "C", state: "ST", zip: "123456" } }) },
    { params: Promise.resolve({ id: "addr-1" }) }
  );
  assert.equal(res.status, 401);

  // Wrong owner / missing address -> 404
  PATCH = await loadPatchHandler({ getSession: async () => ({ userId: "user-2" }), prisma });
  res = await PATCH(
    { json: async () => ({ address: { street: "S", city: "C", state: "ST", zip: "123456" } }) },
    { params: Promise.resolve({ id: "addr-1" }) }
  );
  assert.equal(res.status, 404);

  // Missing required fields -> 400
  PATCH = await loadPatchHandler({ getSession: async () => ({ userId: "user-1" }), prisma });
  res = await PATCH(
    { json: async () => ({ address: { street: "", city: "Dholpur", state: "Rajasthan", zip: "" } }) },
    { params: Promise.resolve({ id: "addr-1" }) }
  );
  assert.equal(res.status, 400);

  // Valid update -> 200
  res = await PATCH(
    {
      json: async () => ({
        address: {
          name: "Shubham",
          phone: "9876543210",
          street: "42 New Colony",
          landmark: "Near Park",
          city: "Dholpur",
          state: "Rajasthan",
          zip: "328001",
          country: "India",
        },
      }),
    },
    { params: Promise.resolve({ id: "addr-1" }) }
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.address.street, "42 New Colony");
  assert.equal(body.address.landmark, "Near Park");
  assert.equal(updatedArgs.where.id, "addr-1");
});

// create the store
import { saveWithImages, storeError } from "@/lib/storeImages";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST(request) {
    try {
        const session = await getSession();
    const userId = session?.userId;
        if (!userId) return Response.json({ error: "Sign in to apply for a store." }, { status: 401 });
        // get the data from the form
        const formData = await request.formData()

        const name = formData.get("name")
        const username = formData.get("username")
        const description = formData.get("description")
        const image = formData.get("image")
        const email = formData.get("email")
        const contact = formData.get("contact")
        const address = formData.get("address")

        if (!name || !username || !description || !image || !email || !contact || !address) {
            return NextResponse.json({ error: "Missing store info" }, { status: 400 })
            
        }
        // check if user have already registered a store

        const store = await prisma.store.findFirst({
            where: {
                userId: userId
            }
        })

        // if store is already registered then send status of store
        if (store) {
            return NextResponse.json({ status: store.status })
        }


        // check if the username is already taken

        const isUsernameTaken = await prisma.store.findFirst({
            where: {
                username: username.toLowerCase()
            }
        })

        if (isUsernameTaken) {
            return NextResponse.json({
                error: "Username is already taken"
            },
                {
                    status: 400
                })
        }

        await saveWithImages(async upload => {
            const logo = await upload(image, "logos", 500);
            await prisma.store.create({
                data: { name, userId, username: username.toLowerCase(), description, logo: logo.url, email, contact, address }
            });
        });

        return NextResponse.json({ message: "Applied, waiting for Approval." }, { status: 201 })

    } catch (error) { 
        return storeError(error)
    }

}


// check if the user already registered a store if yes then send a status of store


export async function GET(request) {
    try { 
        const session = await getSession();
    const userId = session?.userId;
        if (!userId) return Response.json({ error: "Sign in to apply for a store." }, { status: 401 });
        const store = await prisma.store.findFirst({
            where: {
                userId: userId
            }
        })

        if (store) {
            return NextResponse.json({ status: store.status })
        }


        return NextResponse.json({ status: "not registered" })
    }
    catch (error) {
        console.log("STORE CREATE ERROR", error);
        return NextResponse.json({ error: error.code || error.message }, { status: 400 })
    }
}



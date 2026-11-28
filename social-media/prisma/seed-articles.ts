import { prisma } from "../lib/prisma";

const username = process.env.SEED_USERNAME;

const categories = [
    {
        name: "Technology",
        images: [
            "https://images.unsplash.com/photo-1518770660439-4636190af475",
            "https://images.unsplash.com/photo-1519389950473-47ba0277781c",
            "https://images.unsplash.com/photo-1516321318423-f06f85e504b3",
            "https://images.unsplash.com/photo-1517430816045-df4b7de11d1d",
            "https://images.unsplash.com/photo-1485827404703-89b55fcc595e",
        ],
        titles: [
            "How Technology Is Changing Everyday Life",
            "The Future of Artificial Intelligence",
            "Simple Ways to Improve Digital Security",
            "Why Smart Devices Are Becoming Popular",
            "Technology Trends Worth Understanding",
        ],
    },
    {
        name: "Design",
        images: [
            "https://images.unsplash.com/photo-1498050108023-c5249f4df085",
            "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8",
            "https://images.unsplash.com/photo-1499951360447-b19be8fe80f5",
            "https://images.unsplash.com/photo-1545235617-9465d2a55698",
            "https://images.unsplash.com/photo-1559028012-481c04fa702d",
        ],
        titles: [
            "The Importance of Design in Daily Life",
            "Minimalist Design for Beginners",
            "How Colors Influence Visual Design",
            "Creating a Better User Experience",
            "Design Inspiration from Everyday Objects",
        ],
    },
    {
        name: "Data",
        images: [
            "https://images.unsplash.com/photo-1460925895917-afdab827c52f",
            "https://images.unsplash.com/photo-1551288049-bebda4e38f71",
            "https://images.unsplash.com/photo-1543286386-713bdd548da4",
            "https://images.unsplash.com/photo-1553877522-43269d4ea984",
            "https://images.unsplash.com/photo-1518186285589-2f7649de83e0",
        ],
        titles: [
            "Understanding Data in the Modern World",
            "How Data Helps Us Make Decisions",
            "A Beginner's Guide to Data Visualization",
            "The Role of Data in Everyday Technology",
            "Turning Information into Useful Insights",
        ],
    },
    {
        name: "Food",
        images: [
            "https://images.unsplash.com/photo-1504674900247-0877df9cc836",
            "https://images.unsplash.com/photo-1490645935967-10de6ba17061",
            "https://images.unsplash.com/photo-1547592180-85f173990554",
            "https://images.unsplash.com/photo-1470214304380-aadaedcfff1b",
            "https://images.unsplash.com/photo-1498837167922-ddd27525d352",
        ],
        titles: [
            "Exploring the Joy of Simple Food",
            "Comfort Food for a Busy Day",
            "Why Food Brings People Together",
            "A Beginner's Guide to Balanced Meals",
            "Discovering New Flavors and Recipes",
        ],
    },
    {
        name: "Travel",
        images: [
            "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b",
            "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee",
            "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1",
            "https://images.unsplash.com/photo-1501785888041-af3ef285b470",
            "https://images.unsplash.com/photo-1469474968028-56623f02e42e",
        ],
        titles: [
            "The Beauty of Exploring New Places",
            "How to Plan a Simple Weekend Trip",
            "Travel Tips for First-Time Explorers",
            "Finding Inspiration Through Travel",
            "Making Meaningful Memories on a Trip",
        ],
    },
];

const dummyAuthors = [
    {
        name: "Alya Putri",
        username: "dummy_alya",
        email: "dummy.alya@seed.local",
    },
    {
        name: "Kevin Wijaya",
        username: "dummy_kevin",
        email: "dummy.kevin@seed.local",
    },
    {
        name: "Michelle Tan",
        username: "dummy_michelle",
        email: "dummy.michelle@seed.local",
    },
    {
        name: "Daniel Pratama",
        username: "dummy_daniel",
        email: "dummy.daniel@seed.local",
    },
    {
        name: "Natasha Lim",
        username: "dummy_natasha",
        email: "dummy.natasha@seed.local",
    },
];

    async function main() {
    if (!username) {
        throw new Error(
        "Set SEED_USERNAME to your existing account username."
        );
    }

    const user = await prisma.user.findUnique({
        where: { username },
    });

    if (!user) {
        throw new Error(`User @${username} was not found.`);
    }

    const mutedWords = ["spoiler", "drama", "spam"];
    for (const word of mutedWords) {
        const existingWord = await prisma.mutedWord.findFirst({
            where: {
                userId: user.id,
                word,
            },
        });
        if (!existingWord) {
            await prisma.mutedWord.create({
                data: {
                    userId: user.id,
                    word,
                },
            });
        }
    }

    const mutedAccounts = [
        "dummy_alya",
        "dummy_kevin",
    ];
    for (const mutedUsername of mutedAccounts) {
        await prisma.mutedAccount.upsert({
            where: {
                userId_username: {
                    userId: user.id,
                    username: mutedUsername,
                },
            },
            update: {},
            create: {
                userId: user.id,
                username: mutedUsername,
            },
        });
    }
    const blockedAccounts = [
        "dummy_michelle",
        "dummy_daniel",
    ];
    for (const blockedUsername of blockedAccounts) {
        await prisma.blockedAccount.upsert({
            where: {
                userId_username: {
                    userId: user.id,
                    username: blockedUsername,
                },
            },
            update: {},
            create: {
                userId: user.id,
                username: blockedUsername,
            },
        });
    }
    console.log("Dummy mute and block data added successfully!");

    const authors = await Promise.all(
        dummyAuthors.map((author) =>
            prisma.user.upsert({
                where: {
                    username: author.username,
                },
                update: {
                    name: author.name,
                },
                create: {
                    name: author.name,
                    username: author.username,
                    email: author.email,
                },
            })
        )
    );

    const seededArticles: { id: string; category: string }[] = [];
    for (const [categoryIndex, category] of categories.entries()) {
        for (const [titleIndex, title] of category.titles.entries()) {
        const author =
            authors[
                (categoryIndex * category.titles.length + titleIndex) %
                    authors.length
            ];
        let article = await prisma.article.findFirst({
            where: {
                title,
                category: category.name,
            },
        });
        if (article && article.authorId !== author.id) {
            article = await prisma.article.update({
                where: {
                    id: article.id,
                },
                data: {
                    authorId: author.id,
                },
            });
        }
        if (!article) {
            article = await prisma.article.create({
            data: {
                authorId: author.id,
                title,
                category: category.name,
                content: `${title}.
                This article explores ${title.toLowerCase()} and why it matters in our daily lives. Through simple examples and practical ideas, we can understand the topic more clearly and discover how it connects to our experiences.
                Learning something new does not always require complicated steps. Starting with the basics, observing what happens around us, and staying curious can help us develop a better understanding of this subject.
                There are many ways to apply these ideas in everyday life. The most important thing is to keep exploring, learn from different perspectives, and find what works best for us.`,
                coverImageUrl: `${category.images[titleIndex]}?auto=format&fit=crop&w=1200&q=80`,
                status: "published",
                publishedAt: new Date(),
            },
            });
        }

        if (article) {
            article = await prisma.article.update({
                where: {
                    id: article.id,
                },
                data: {
                    coverImageUrl: `${category.images[titleIndex]}?auto=format&fit=crop&w=1200&q=80`,
                    authorId: author.id,
                },
            });
        }

        seededArticles.push({
            id: article.id,
            category: category.name,
        });
        }
    }

    for (const category of categories) {
        const article = seededArticles.find(
        (item) => item.category === category.name
        );
        if (!article) continue;
        const existingBookmark = await prisma.articleBookmark.findUnique({
        where: {
            articleId_userId: {
            articleId: article.id,
            userId: user.id,
            },
        },
        });
        if (!existingBookmark) {
        await prisma.articleBookmark.create({
            data: {
            articleId: article.id,
            userId: user.id,
            },
        });
        }
    }

    console.log("Dummy articles added successfully!");
    console.log("5 articles per category: Technology, Design, Data, Food, Travel");
    console.log("5 articles bookmarked for Saved.");
    }

    main()
    .catch((error) => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

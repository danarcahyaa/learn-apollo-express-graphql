# Learning GraphQL with Apollo Server & Express

A simple guide documenting my journey learning GraphQL fundamentals using Apollo Server and Express.js.

---

## What is GraphQL?

GraphQL is a query language for APIs that allows clients to request exactly the data they need. Unlike REST APIs with multiple endpoints, GraphQL uses a single endpoint where clients specify their data requirements.

**Key benefits:**
- Request only the data you need
- Single endpoint for all queries
- Strongly typed schema
- Better developer experience with built-in documentation


## Core Concepts

### Schema (typeDefs)
Defines the structure of your data and available operations. Written in GraphQL Schema Definition Language (SDL).
```graphql
type User {
  id: ID!
  name: String!
  email: String!
}

type Query {
  users: [User!]!
  user(id: ID!): User
}
```

### Resolvers
Functions that return data for each field in your schema.
```javascript
const resolvers = {
  Query: {
    users: () => getAllUsers(),
    user: (parent, args) => getUserById(args.id),
  },
};
```

### Queries
Read operations to fetch data from the server.
```graphql
query {
  users {
    id
    name
    email
  }
}
```

### Mutations
Write operations to create, update, or delete data.
```graphql
type Mutation {
  createUser(name: String!, email: String!): User!
}

mutation {
  createUser(name: "John", email: "john@example.com") {
    id
    name
  }
}
```

---

## What I Learned

- GraphQL uses a **type system** to define data structure
- **Queries** fetch data, **Mutations** modify data
- Clients can request nested relationships in a single query
- Resolvers connect schema definitions to actual data sources
- The `!` symbol means a field is required (non-nullable)

---

## Running the Server
```bash
npm run dev
```

---

## Resources

- [Apollo Server Docs](https://www.apollographql.com/docs/apollo-server/)
- [GraphQL Official](https://graphql.org/)
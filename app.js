import {ApolloServer} from "@apollo/server";
import {startStandaloneServer} from "@apollo/server/standalone";
import {ApolloServerErrorCode} from "@apollo/server/errors";
import {GraphQLError} from "graphql";

const generateRandomString = (length) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const books = [
  {
    id: "eybshubheu82",
    title: 'The Awakening',
    authorId: 'eyshuiuaibud',
    body: 'This is body of my book',
    createdAt: '2019-01-01',
  },
  {

    id: "eysjhdbhwuqu8",
    title: 'City of Glass',
    authorId: 'eyhsuiaubuie',
    body: 'This is body of my book',
    createdAt: '2019-01-01',
  },
  {

    id: "eyhshjbheiu",
    title: 'Psychology of Money',
    authorId: 'eyhsuiaubuie',
    body: 'This is body of my book',
    createdAt: '2019-01-01',
  },
];



const authors = [
  {
    id: "eyshuiuaibud",
    name: "Paul Auster",
    publicationCount: 10,
  },
  {
    id: "eyhsuiaubuie",
    name: "Devan Trigno",
    publicationCount: 20,
  },
];

const categories = [
  {
    id: "eyshdi982",
    name: "Fiction",
  },
  {
    id: "eysjcijei0",
    name: "Non-Fiction",
  },
  {
    id: "eyxcnjsidjc9",
    name: "Science",
  },
  {
    id: "eyskjcjh9",
    name: "History",
  },
  {
    id: "eyskjcje0",
    name: "Self Improvement",
  },
  {
    id: "eyskjcje1",
    name: "Health",
  }
]

const bookCategories = [
  {
    id: "eyshkjde9",
    bookId: "eybshubheu82",
    categoryId: "eyshdi982",
  },
  {
    id: "eysjeijui1",
    bookId: "eybshubheu82",
    categoryId: "eyxcnjsidjc9",
  },
  {
    id: "eyshjcei3",
    bookId: "eysjhdbhwuqu8",
    categoryId: "eyskjcjh9",
  },
  {
    id: "eysdhcbjh8",
    bookId: "eyhshjbheiu",
    categoryId: "eyskjcje0",
  },
  {
    id: "eyskjcu9",
    bookId: "eyhshjbheiu",
    categoryId: "eyskjcjh9",
  }
]

// typeDefs
const typeDefs = `#graphql
    type Book {
      id: String!
      title: String!
      body: String!
      authorId: String!
      author: Author!
      categories: [Category]!
      createdAt: String!
    }
    
    type Author {
      id: String!
      name: String!
      publicationCount: Int!
      books: [Book]!
    }
    
    type Category {
      id: String!
      name: String!
      books: [Book]!
    }
   
    union SearchResult = Book | Author
    
    type Query {
       books: [Book]!
       authors: [Author]!
       categories: [Category]!
       book(id: String!): Book
    }
    
    input BookInput {
       title: String!
       body: String!
       categories: [String!]!
    }
    
    input UpdateBookInput {
        title: String!
        body: String!
    }
    
    
    type Mutation {
       addBook(book: BookInput!): [Book]!
       addBookCategories(bookId: String!, categoryId: String!): Book!
       updateBook(id: String!, book: UpdateBookInput!): [Book]!
       deleteBook(id: String!): [Book]!
       
    }
`

const resolvers = {
  Query: {
    books: (parent, args, contextValue) => {
      if(!contextValue.authScope) throw new GraphQLError(
          'Forbidden', {
            extensions: {
              code: 'FORBIDDEN',
              http: {
                status: 403
              }
            },
          }
      )
      return books;
    },
    authors: (_, __) => {
      return authors;
    },
    categories: (_, __) => {
      return categories;
    },
    book: (parent, args, _) => {
      const book = books.find((book) => book.id === args.id)

      if(!book) {
        throw new GraphQLError(
            'Book not found', {
              extensions: {
                code: 'BOOK_NOT_FOUND',
                http: {
                  status: 404
                }
              },

            }
        )
      }
    }
  },

  /**
   * Sharing Context
   *
   * This is important when we need to query specific data.
   * We know that data between books and authors is related. So, when we need to query author data only, make sure
   * books are not executed either. So, we are only querying author data only.
   *
   * At sharing context, we received a parent argument.
   * This argument as the parent that related to their child.
   *
   * For examples:
   * `Book` related to `Author`.
   * So, we create a sharing context between `Book` and `Author`
   *
   * 1. `Book` as the parent. Then, `Author` as child
   * 2. `Author` as the parent. Then, `Book` as a child
   */
  Book: {
    // The parent is `Book`. `Author` is child
    author(parent) {
      return authors.find((author) => author.id === parent.authorId)
    },
    categories(parent) {
      return categories.filter((category) => bookCategories.find((bookCategory) => bookCategory.bookId === parent.id && bookCategory.categoryId === category.id))
    }
  },
  Author: {
   books(parent) {
     return books.filter((book) => book.authorId === parent.id)
    }
  },
  Category: {
    books(parent) {
      return books.filter((book) => bookCategories.find((bookCategory) => bookCategory.categoryId === parent.id))
    }
  },

  Mutation: {
    addBook(_obj, args, _contextValue) {
      if(!_contextValue.authScope) throw new GraphQLError(
          'Unauthenticated', {
            extensions: {
              code: 'UNAUTHENTICATED',
              http: {
                status: 401
              }
            },
          }
      )

      const authorId = _contextValue.authScope.split(' ')[1];
      const categoriesIds = categories.map((category) => category.id)
      const filteredCategoriesIds = args.book.categories.filter((categoryId) => categoriesIds.includes(categoryId))

      if(filteredCategoriesIds.length !== args.book.categories.length) {
        throw new GraphQLError(
            'Invalid categories', {
              extensions: {
                code: 'INVALID_CATEGORIES',
                http: {
                  status: 400
                }
              },
            }
        )
      }

      const newBook = {
        id: generateRandomString(10),
        authorId: authorId,
        ...args.book,
        createdAt: new Date().toISOString(),
      }

      filteredCategoriesIds.forEach((id) => {
        bookCategories.push({
          id: generateRandomString(10),
          bookId: newBook.id,
          categoryId: id,
        })
      })

      books.push(newBook)
      return books.filter((book) => book.authorId === authorId)
    },

    addBookCategories(_obj, args, _contextValue) {
      if(!_contextValue.authScope) throw new GraphQLError(
          'Unauthenticated', {
            extensions: {
              code: 'UNAUTHENTICATED',
              http: {
                status: 401
              }
            },
          }
      )

      const authorId = _contextValue.authScope.split(' ')[1];

      const category = categories.find((category) => category.id === args.categoryId)
      if(!category) throw new GraphQLError(
          'Category not found', {
            extensions: {
              code: 'CATEGORY_NOT_FOUND',
              http: {
                status: 404
              }
            },
          }
      )

      const book = books.find((book) => book.id === args.bookId)
      if(!book) throw new GraphQLError(
          'Book not found', {
            extensions: {
              code: 'BOOK_NOT_FOUND',
              http: {
                status: 404
              }
            },
          }
      )

      if(book.authorId !== authorId) throw new GraphQLError(
          'Forbidden', {
            extensions: {
              code: 'FORBIDDEN',
              http: {
                status: 403
              }
            },
          }
      )

      const bookCategory = bookCategories.find(
          bookCategory => bookCategory.bookId === args.bookId && bookCategory.categoryId === args.categoryId
      )

      if(bookCategory) throw new GraphQLError(
          'Category already in books', {
            extensions: {
              code: 'BOOK_ALREADY_IN_CATEGORY',
              http: {
                status: 409
              }
            },
          }
      )

      bookCategories.push({
        id: generateRandomString(10),
        bookId: args.bookId,
        categoryId: args.categoryId,
      })

      return books.find((book) => book.id === args.bookId)

    },

    updateBook(_obj, args, _contextValue) {
      if(!_contextValue.authScope) throw new GraphQLError(
          'Unauthenticated', {
            extensions: {
              code: 'UNAUTHENTICATED',
              http: {
                status: 401
              }
            },
          }
      )

      const authorId = _contextValue.authScope.split(' ')[1];

      return books.map((book) => {
        if(book.id === args.id && book.authorId !== authorId) throw new GraphQLError(
            'Forbidden', {
              extensions: {
                code: 'FORBIDDEN',
                http: {
                  status: 403
                }
              },
            }
        )

        if (book.id === args.id) {
            return {
              id: book.id,
              title: args.book.title,
              body: args.book.body,
              authorId: book.authorId,
              createdAt: book.createdAt,
            }
        }

        return book;
      })
    },

    deleteBook(_obj, args, _contextValue) {
      if(!_contextValue.authScope) throw new GraphQLError(
          'Unauthenticated', {
            extensions: {
              code: 'UNAUTHENTICATED',
              http: {
                status: 401
              }
            },
          }
      )

      const authorId = _contextValue.authScope.split(' ')[1];
      const currentBookCount = books.length;

      const deletedBooks = books.filter((book) => {
        if(book.id === args.id && book.authorId !== authorId) throw new GraphQLError(
            'Forbidden', {
              extensions: {
                code: 'FORBIDDEN',
                http: {
                  status: 403
                }
              },
            }
        )

        if(book.id !== args.id) return book;
      })

      if(currentBookCount === deletedBooks.length) throw new GraphQLError(
          'Book not found', {
            extensions: {
              code: 'BOOK_NOT_FOUND',
              http: {
                status: 404
              }
            },
          }
      )

      return deletedBooks;
    }
  }
}

// Apollo server
const server = new ApolloServer({
  typeDefs,
  resolvers,
  formatError: (formattedError, error) => {
      if(formattedError.extensions.code === ApolloServerErrorCode.INTERNAL_SERVER_ERROR) {
        return {
          extensions: {
            code : formattedError.extensions.code,
          },
          message: "Something went wrong with our server",
        }
      }

      return {
        message: formattedError.message,
        extensions: {
          code: formattedError.extensions.code,
        }
      };
  }
})

const {url} = await startStandaloneServer(server, {
  listen: {port: 4000},

  /**
   * Context Value
   *
   * Context value is an object shared to all resolvers.
   * For example, we need authentication for each resolver.
   * So, we make a context value to get a token from the request.
   */
  context: ({req, res}) => ({
    authScope: req.headers.authorization
  })
})


console.log(`🚀 Server ready at ${url}`)
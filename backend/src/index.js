import express from "express";
import dotenv from "dotenv";
import morgan from "morgan";
import path from "path";

dotenv.config();
import fs from "fs";
import { Client } from "@elastic/elasticsearch";
import cors from "cors";
import {
  db,
  filedataExtractor,
  loadExcelDataFromMongo
} from "./file_loader.js";

const app = express();

const __dirname = path.resolve();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(cors());



const client = new Client({
  node: 'https://localhost:9200',
  auth: {
    username: 'elastic',
    password: '-HaCnMBbis_60viGkZv2'
  },
  tls: {
    rejectUnauthorized: false // Skip SSL verification for local dev
  }
});

console.log("Client:", await client.info());
app.get("/load-excel", async (req, res) => {
  const data = await loadExcelDataFromMongo();
  res.status(200).json(data);
});
app.post("/fileLoad", async (req, res) => {
  try {
    const response = filedataExtractor();
    res.status(200).json(response);
  } catch (error) {
    console.log("error =>", error);
    res.status(400).json("Error in connecting to ElasticSearch");
    process.exit(1);
  }
});
app.post("/insert-data", async (req, res) => {
  try {
    const startTimer = Date.now();

    const data = await filedataExtractor();
     console.log("PDF data count:", data.length);
    const response = await client.helpers.bulk({
      datasource: data,
      onDocument: (doc) => ({ index: { _index: "search-pdf" } })
    });
    const excelData = await loadExcelDataFromMongo();
    await client.helpers.bulk({
      datasource: excelData,  
      onDocument: (doc) => ({ index: { _index: "search-pdf" } })
    });
    const endTimer = Date.now();
    console.log("Time taken to insert data:", endTimer - startTimer, "ms");
    res.status(200).json("Data inserted successfully");
  } catch (error) {
    console.error("An error occurred while inserting data:", error);
    res.status(400).json("Error in inserting data");
  }
});
app.get("/search", async (req, res) => {
  try {
    const query = req.query.inputValue;
    console.log("Query:", query);
    if (!query) {
      return res.status(400).json("Query is required");
    }
    const response = await client.search({
      index: "search-pdf",
      size: 100,
      sort: ["_score", { page_number: "asc" }, { section_number: "asc" }],
      query: {
        match: {
          section_content: {
            query: query,
            fuzziness: "AUTO",
            prefix_length: 2,
            max_expansions: 5
          }
        }
      },
      collapse: {
        field: "file_name"
      },
      highlight: {
        pre_tags: ["<b>"],
        post_tags: ["</b>"],
        fields: {
          section_content: {}
        }
      }
    })

    let pdfNames = response.hits.hits
    .map((hit) => hit._source.file_name)
    .flat()
    .map(name => name.replace('PDF-', '').replace('.pdf', '')); // Extract just the number

     console.log("PDF Names:", pdfNames);

    const metaResponse = await client.search({
      index: "meta-data",
      body: {
        query: {
          bool: {
            must: [
              {
                terms: {
                  file_name: pdfNames
                }
              }
            ]
          }
        }
      }
    });
    const flattenedMetaHits = metaResponse.hits.hits.map((hit) => ({
      ...hit._source,
      _index: hit._index,
      _id: hit._id,
      _score: hit._score
    }));
    console.log("meta response ", flattenedMetaHits);

    const flattenedHits = response.hits.hits.map((hit) => ({
      ...hit._source,
      _highlight: hit.highlight,
      _index: hit._index,
      _id: hit._id,
      _score: hit._score
    }));
    // console.log(flattenedMetaHits)
    res.status(200).json({
      status: "success",
      metaData: flattenedMetaHits || [],
      total: response?.hits?.hits.length || 0,
      data: flattenedHits
    });
  } catch (error) {
    console.error("An error occurred while searching:", error);
    res.status(400).json("Error in searching");
  }
});
app.post("/create-index-pdf", async (req, res) => {
  try {
    await client.indices.create({
      index: "search-pdf",
      body: {
        settings: {
          "index.mapping.coerce": false,
          "index.mapping.total_fields.limit": 999999,
          "index.mapping.nested_objects.limit": 999999
        },
        mappings: {
          properties: {
            page_number: {
              type: "integer"
            },
            file_name: {
              type: "keyword"
            },
            file_total_pages: {
              type: "long"
            },
            section_content: {
              type: "text",
              analyzer: "standard"
            },
            section_number: {
              type: "integer"
            },
            file_type: {
              type: "text"
            }
          }
        }
      }
    });
    res.status(200).json("Index created successfully");
  } catch (error) {
    console.error("An error occurred while creating the index:", error);
    res.status(400).json("Error in creating index");
  }
});
app.post("/create-index-metadata", async (req, res) => {
  try {
    await client.indices.create({
      index: "meta-data",
      body: {
        settings: {
          "index.mapping.coerce": false,
          "index.mapping.total_fields.limit": 999999,
          "index.mapping.nested_objects.limit": 999999
        },
        mappings: {
          properties: {
            banks: {
              type: "text"
            },
            entities: {
              type: "text"
            },
            gstins: {
              type: "text"
            },
            file_name: {
              type: "keyword"
            },
            recipients: {
              type: "text"
            },
            sections: {
              type: "text"
            },
            suppliers: {
              type: "text"
            },
            vehicle_nums: {
              type: "text"
            }
          }
        }
      }
    });
    res.status(200).json("Index created successfully");
  } catch (error) {
    console.error("An error occurred while creating the index:", error);
    res.status(400).json("Error in creating index");
  }
});
app.post("/insert-metadata", async (req, res) => {
  try {
    const metaData = await db();

    await insertMetaData(metaData);
    res.status(200).json("Metadata inserted successfully");
  } catch (error) {
    console.error("An error occurred while inserting metadata:", error);
    res.status(400).json("Error in inserting metadata");
  }
});
app.delete("/delete-index-pdf", async (req, res) => {
  try {
    await client.indices.delete({
      index: "search-pdf"
    });
    res.status(200).json("Index deleted successfully");
  } catch (error) {
    console.error("An error occurred while deleting the index:", error);
    res.status(400).json("Error in deleting index");
  }
});
app.delete("/delete-index-metadata", async (req, res) => {
  try {
    await client.indices.delete({
      index: "meta-data"
    });
    res.status(200).json("Index deleted successfully");
  } catch (error) {
    console.error("An error occurred while deleting the index:", error);
    res.status(400).json("Error in deleting index");
  }
});
export async function insertMetaData(metaData) {
  try {
    const response = await client.helpers.bulk({
      datasource: metaData,
      onDocument: (doc) => ({ index: { _index: "meta-data" } })
    });
    console.log("Metadata inserted successfully:", response);
  } catch (error) {
    console.error("Error inserting metadata:", error);
  }
}

app.get("/file/:fileName", (req, res) => {
  try {
    const { fileName } = req.params;
    const filePath = path.join(__dirname, "pdf_files", fileName);

    // Check if the file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File not found" });
    }

    // Send the file to the client
    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({ status: "error", message: error.message });
  }
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});

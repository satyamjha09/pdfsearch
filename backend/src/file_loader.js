import { MongoClient } from "mongodb"; // Rename the imported function locally

import fs from "fs";
import path from "path";
import { getDocument } from "pdfjs-dist";

export async function filedataExtractor() {
  const directoryPath = "./pdf_files";
  let finalSections = [];

  try {
    const files = fs.readdirSync(directoryPath);
    console.log("Files found:", files);
    console.log("Files count:", files.length);

    // Filter only PDF files
    const pdfFiles = files.filter(file => file.endsWith('.pdf'));
    console.log("PDF files found:", pdfFiles);
    console.log("PDF files count:", pdfFiles.length);

    if (pdfFiles.length === 0) {
      console.log("No PDF files in pdf_files directory");
      return [];
    }

    for (const file of pdfFiles) {
      const filePath = path.join(directoryPath, file);
      console.log(`Processing file: ${filePath}`);

      try {
        // Use pdfjs-dist to load the PDF document
        const loadingTask = getDocument(filePath);
        const pdfDocument = await loadingTask.promise;

        const pages = [];

        // Loop through each page in the PDF and extract the text
        for (let i = 1; i <= pdfDocument.numPages; i++) {
          const page = await pdfDocument.getPage(i);
          const textContent = await page.getTextContent();
          const lines = textContent.items.map((item) => item.str);

          pages.push({ page_number: i, lines: lines });
        }

        // Process the lines to combine them into sections
        let fileSectionCount = 0;
        for (let i = 0; i < pages.length; i++) {
          let lines = pages[i].lines;
          let combinedSections = [];
          for (let j = 0; j < lines.length; j += 5) {
            let sectionContent = lines.slice(j, j + 20).join(" ");
            combinedSections.push({
              file_name: file,
              file_total_pages: pages.length,
              page_number: pages[i].page_number,
              section_number: Math.floor(j / 3) + 1,
              section_content: sectionContent,
              file_type: "pdf"
            });
          }
          fileSectionCount += combinedSections.length;
          finalSections = finalSections.concat(combinedSections);
        }
        console.log(`Processed ${file}: ${fileSectionCount} sections`);
      } catch (fileError) {
        console.error(`Error processing file ${file}:`, fileError.message);
        continue; // Skip this file and continue with next
      }
    }

    console.log("Final sections count:", finalSections.length);
    return finalSections;
  } catch (error) {
    console.error("Error reading directory:", error);
    return [];
  }
}

const url =
  "mongodb+srv://cieb_dev:2ivYpQPH1ccmFPwa@ceib.bogvqif.mongodb.net/CEIB";
const client = new MongoClient(url);

export async function db() {
  // Use connect method to connect to the server
  await client.connect();
  console.log("Connected successfully to server");
  const db = client.db("CEIB");
  const collection = db.collection("info_search_copy");

  const findResult = await collection
    .find({})
    .project({ text: 0, _id: 0 })
    .toArray();
  const pdfNames = await collection.distinct("source");
  let pdfData = pdfNames.map((pdfName) => ({
    file_name: pdfName,
    banks: [],
    gstins: [],
    vehicle_nums: [],
    sections: [],
    entities: [],
    recipients: [],
    suppliers: []
  }));

  for (let i = 0; i < findResult.length; i++) {
    const data = findResult[i];
    const pdfName = data.source;
    const index = pdfNames.indexOf(pdfName);
    // console.log(data)
    if (index !== -1) {
      pdfData[index].entities = pdfData[index].entities.concat(
        data.entities || []
      );
      pdfData[index].recipients = pdfData[index].recipients.concat(
        data.recipients || []
      );
      // console.log(data.suppliers)
      pdfData[index].suppliers = pdfData[index].suppliers.concat(
        data.suppliers || []
      );
      pdfData[index].banks = pdfData[index].banks.concat(data.bank || []);
      pdfData[index].gstins = pdfData[index].gstins.concat(data.gstin || []);
      pdfData[index].vehicle_nums = pdfData[index].vehicle_nums.concat(
        data.vehicle_num || []
      );
      pdfData[index].sections = pdfData[index].sections.concat(
        data.section || []
      );
    }
  }
  // console.log("PDF Data =>", pdfData);
  // Loop through each PDF data
  for (let i = 0; i < pdfData.length; i++) {
    const data = pdfData[i];

    // Loop through each field in the PDF data object
    Object.keys(data).forEach((field) => {
      // Use Set to store unique values
      const uniqueValues = new Set(data[field]);
      // Convert Set back to array
      pdfData[i][field] = Array.from(uniqueValues);
    });
  }

  pdfData = pdfData.map((data) => {
    const { file_name, ...rest } = data;
    return { file_name: file_name.join(""), ...rest };
  });
  // console.log("PDF Data =>", pdfData);
  return pdfData;
}

export async function loadExcelDataFromMongo() {
  try {
    await client.connect();
    console.log("Connected successfully to server");
    const db = client.db("CEIB");
    const collection = db.collection("structured_info_search");
    const data = await collection.find({}).toArray();

    let modifiedData = [];
    for (let i = 0; i < data.length; i++) {
      const {
        page_number,
        file_name,
        file_type,
        description: section_content
      } = data[i];
      modifiedData.push({
        page_number,
        file_name,
        file_type,
        section_content,
        section_number: 0,
        file_total_pages: 0
      });
    }
    return modifiedData;
  } catch (error) {
    console.error("An error occurred while loading excel data:", error);
    return [];
  }
}

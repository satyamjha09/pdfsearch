/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useState } from 'react';
import './App.css';
import { IconFileTypePdf } from './assets/IconFileTypePdf';
import axios from 'axios';
import '@react-pdf-viewer/core/lib/styles/index.css';

function App() {

	const [selectedTab, setSelectedTab] = useState('search')
	const [inputValue, setInputValue] = useState('')
	const [sortBy, setSortBy] = useState('relevance')
	const [docs, setDocs] = useState([])
	const [metaData, setMetaData] = useState([])
	const [filteredDocs, setFilteredDocs] = useState([])
	const [openedFilterBox, setOpenedFilterBox] = useState('')
	const [loading, setLoading] = useState(false)
	const [pdfBlobUrl, setPdfBlobUrl] = useState(null)
	const [selectedFilters, setSelectedFilters] = useState({
		bank: '',
		gstin: '',
		vehicleNum: '',
		section: '',
		entities: '',
		recipients: '',
		suppliers: '',
	})
	// filters states
	const [bank, setBank] = useState([]);
	const [gstin, setGstin] = useState([]);
	const [vehicleNum, setVehicleNum] = useState([]);
	const [section, setSection] = useState([]);
	const [entities, setEntities] = useState([]);
	const [recipients, setRecipients] = useState([]);
	const [suppliers, setSuppliers] = useState([]);
	const [loadBtns, setLoadBtns] = useState(false);
	//filtered states
	const [filteredBank, setFilteredBank] = useState([]);
	const [filteredGstin, setFilteredGstin] = useState([]);
	const [filteredVehicleNum, setFilteredVehicleNum] = useState([]);
	const [filteredSection, setFilteredSection] = useState([]);
	const [filteredEntities, setFilteredEntities] = useState([]);
	const [filteredRecipients, setFilteredRecipients] = useState([]);
	const [filteredSuppliers, setFilteredSuppliers] = useState([]);
	//filter input states
	const [bankInput, setBankInput] = useState('');
	const [gstinInput, setGstinInput] = useState('');
	const [vehicleNumInput, setVehicleNumInput] = useState('');
	const [sectionInput, setSectionInput] = useState('');
	const [entitiesInput, setEntitiesInput] = useState('');
	const [recipientsInput, setRecipientsInput] = useState('');
	const [suppliersInput, setSuppliersInput] = useState('');

	const handleDownloadExcel = async (file_name) => {
		try {
			const response = await fetch(
				`${import.meta.env.VITE_SERVER_URL}/file/${file_name}`,
				{
					method: 'GET',
					headers: {
						'Content-Type':
							'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
					},
				}
			);

			if (!response.ok) {
				throw new Error('Failed to download Excel file');
			}

			const blob = await response.blob();
			const url = URL.createObjectURL(blob);

			// Create a link element for downloading the file
			const link = document.createElement('a');
			link.href = url;
			link.download = file_name; // Set the filename for download
			document.body.appendChild(link);
			link.click();

			// Clean up
			document.body.removeChild(link);
			URL.revokeObjectURL(url);
		} catch (error) {
			console.error('Error downloading Excel file:', error);
			alert('Failed to download Excel file. Please try again.');
		}
	}

	const handleFetchPDF = async (file_name, page_number) => { 
    setLoading(true);
    try {
        const response = await fetch(
            `${import.meta.env.VITE_SERVER_URL}/file/${file_name}`,
            {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/pdf',
                },
            }
        );

        if (!response.ok) {
            throw new Error('Failed to fetch PDF');
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        
        // --- 2. MODIFIED URL LOGIC ---
        // Append the page number to the URL using the standard PDF fragment (#page=N)
        const pageUrl = page_number 
            ? `${url}#page=${page_number}`
            : url;
        
        setPdfBlobUrl(pageUrl); // <--- Use the new URL with the page number

    } catch (error) {
        console.error('Error fetching PDF:', error);
        alert('Failed to fetch PDF. Please try again.');
    } finally {
        setLoading(false);
    }
};

	function handleInputChange(event) {
		setInputValue(event.target.value);
	}
	useEffect(() => {
		if (inputValue === 'load-data-elastic') {
			setLoadBtns(true);
		} else setLoadBtns(false);
	}, [inputValue]);
	function clearEverything(isForm) {
		if (isForm) {
			setInputValue('');
		}
		setBankInput('');
		setGstinInput('');
		setVehicleNumInput('');
		setSectionInput('');
		setBank([]);
		setGstin([]);
		setVehicleNum([]);
		setSection([]);
		setDocs([]);
		setFilteredBank([]);
		setFilteredGstin([]);
		setFilteredVehicleNum([]);
		setFilteredSection([]);
		setOpenedFilterBox('');
		setSortBy('relevance');
		setEntities([]);
		setRecipients([]);
		setSuppliers([]);
		setFilteredDocs([]);
		setFilteredEntities([]);
		setFilteredRecipients([]);
		setFilteredSuppliers([]);
		setEntitiesInput('');
		setRecipientsInput('');
		setSuppliersInput('');
		setSelectedFilters({
			bank: '',
			gstin: '',
			vehicleNum: '',
			section: '',
			entities: '',
			recipients: '',
			suppliers: '',
		});
		setMetaData([]);
	}
	function handleSelectedTab(tab) {
		setSelectedTab(tab);
	}
	function handleSortBy(event) {
		setSortBy(event.target.value);
		const sortedDocs = docs.sort((a, b) => {
			if (event.target.value === 'relevance') {
				return b._score - a._score;
			} else if (event.target.value === 'page_number') {
				return a.page_number - b.page_number;
			} else {
				return a.section_number - b.section_number;
			}
		});
		setDocs(sortedDocs);
	}
	async function search(e) {
		// API call
		e.preventDefault();
		clearEverything(false);
		try {
			await axios
				.get(`${import.meta.env.VITE_SERVER_URL}/search`, {
					params: {
						inputValue,
					},
					headers: {
						'Content-Type': 'application/json',
						'ngrok-skip-browser-warning': 'teest',
					},
				})
				.then((response) => {
					setDocs(response.data.data);
					setFilteredDocs(response.data.data);
					handleSetMetaData(response.data.metaData);
					setMetaData(response.data.metaData);
				});
		} catch (error) {
			console.log('Error:', error);
		}
	}
	function handleSetMetaData(data) {
		data?.map((meta) => {
			meta.banks.map((bank) => {
				setBank((prev) => [...prev, bank]);
				setFilteredBank((prev) => [...prev, bank]);
			});
			meta.gstins.map((gstin) => {
				setGstin((prev) => [...prev, gstin]);
				setFilteredGstin((prev) => [...prev, gstin]);
			});
			meta.vehicle_nums.map((vehicleNum) => {
				setVehicleNum((prev) => [...prev, vehicleNum]);
				setFilteredVehicleNum((prev) => [...prev, vehicleNum]);
			});
			meta.sections.map((section) => {
				setSection((prev) => [...prev, section]);
				setFilteredSection((prev) => [...prev, section]);
			});
			meta.entities.map((entity) => {
				setEntities((prev) => [...prev, entity]);
				setFilteredEntities((prev) => [...prev, entity]);
			});
			meta.recipients.map((recipient) => {
				setRecipients((prev) => [...prev, recipient]);
				setFilteredRecipients((prev) => [...prev, recipient]);
			});
			meta.suppliers.map((supplier) => {
				setSuppliers((prev) => [...prev, supplier]);
				setFilteredSuppliers((prev) => [...prev, supplier]);
			});
		});
	}
	function selectedFilter(filter, value) {
		setSelectedFilters((prev) => ({ ...prev, [filter]: value }));
	}
	useEffect(() => {
		setFilteredGstin(
			gstin.filter((gst) =>
				gst.toLowerCase().includes(gstinInput.toLowerCase())
			)
		);
	}, [gstinInput]);
	useEffect(() => {
		setFilteredBank(
			bank.filter((b) => b.toLowerCase().includes(bankInput.toLowerCase()))
		);
	}, [bankInput]);
	useEffect(() => {
		setFilteredVehicleNum(
			vehicleNum.filter((v) =>
				v.toLowerCase().includes(vehicleNumInput.toLowerCase())
			)
		);
	}, [vehicleNumInput]);
	useEffect(() => {
		setFilteredSection(
			section.filter((s) =>
				s.toLowerCase().includes(sectionInput.toLowerCase())
			)
		);
	}, [sectionInput]);
	useEffect(() => {
		setFilteredEntities(
			entities.filter((e) =>
				e.toLowerCase().includes(entitiesInput.toLowerCase())
			)
		);
	}, [entitiesInput]);
	useEffect(() => {
		setFilteredRecipients(
			recipients.filter((r) =>
				r.toLowerCase().includes(recipientsInput.toLowerCase())
			)
		);
	}, [recipientsInput]);
	useEffect(() => {
		setFilteredSuppliers(
			suppliers.filter((s) =>
				s.toLowerCase().includes(suppliersInput.toLowerCase())
			)
		);
	}, [suppliersInput]);

	// App.jsx: Starting at useEffect(() => { ... }
useEffect(() => {
    // Step 1: Filter metaData based on selected filters
    const filteredMetaData = metaData.filter((meta) =>
        [
            // Check if selected bank is included in the single, long string in meta.banks[0]
            !selectedFilters.bank || 
            (meta.banks[0] && meta.banks[0].includes(selectedFilters.bank)),
            
            // Apply the same logic to all other multi-value filters
            !selectedFilters.gstin || 
            (meta.gstins[0] && meta.gstins[0].includes(selectedFilters.gstin)),
            
            !selectedFilters.vehicleNum ||
            (meta.vehicle_nums[0] && meta.vehicle_nums[0].includes(selectedFilters.vehicleNum)),
            
            !selectedFilters.section ||
            (meta.sections[0] && meta.sections[0].includes(selectedFilters.section)),
            
            !selectedFilters.entities ||
            (meta.entities[0] && meta.entities[0].includes(selectedFilters.entities)),
            
            !selectedFilters.recipients ||
            (meta.recipients[0] && meta.recipients[0].includes(selectedFilters.recipients)),
            
            !selectedFilters.suppliers ||
            (meta.suppliers[0] && meta.suppliers[0].includes(selectedFilters.suppliers)),
            
        ].every(Boolean)
    );

    // Step 2: Map filteredMetaData to pdfNames
    console.log('filteredMetaData', filteredMetaData);
    const pdfNames = filteredMetaData.map((meta) => meta.file_name);

    // Step 3: Update filtered documents
    console.log(pdfNames);
    setFilteredDocs(
        pdfNames.length > 0
            ? docs.filter(
                  (doc) =>
                      pdfNames.includes(doc.file_name.replace("PDF-", "").replace(".pdf", "")) || doc.file_type === 'excel'
              )
            : []
    );

    // Step 4: Recalculate available filter options dynamically
    const availableFilters = filteredMetaData.reduce(
        (acc, meta) => {
            // NOTE: The logic here is okay because the filter *options* // were already set correctly in handleSetMetaData, and we 
            // are re-calculating them from the filtered metadata.
            acc.banks.push(...(meta.banks || []));
            acc.gstins.push(...(meta.gstins || []));
            acc.vehicleNums.push(...(meta.vehicle_nums || []));
            acc.sections.push(...(meta.sections || []));
            acc.entities.push(...(meta.entities || []));
            acc.recipients.push(...(meta.recipients || []));
            acc.suppliers.push(...(meta.suppliers || []));
            return acc;
        },
        {
            banks: [],
            gstins: [],
            vehicleNums: [],
            sections: [],
            entities: [],
            recipients: [],
            suppliers: [],
        }
    );

    // Step 5: Update state for each filter, removing duplicates and invalid values
    setFilteredBank([...new Set(availableFilters.banks.filter(Boolean))]);
    setFilteredGstin([...new Set(availableFilters.gstins.filter(Boolean))]);
    setFilteredVehicleNum([
        ...new Set(availableFilters.vehicleNums.filter(Boolean)),
    ]);
    setFilteredSection([...new Set(availableFilters.sections.filter(Boolean))]);
    setFilteredEntities([
        ...new Set(availableFilters.entities.filter(Boolean)),
    ]);
    setFilteredRecipients([
        ...new Set(availableFilters.recipients.filter(Boolean)),
    ]);
    setFilteredSuppliers([
        ...new Set(availableFilters.suppliers.filter(Boolean)),
    ]);
}, [selectedFilters, metaData, docs]);

	async function handleCreateTables() {
		setLoading(true);
		try {
			await axios
				.post(`${import.meta.env.VITE_SERVER_URL}/create-index-pdf`, {
					headers: {
						'ngrok-skip-browser-warning': 'teest',
					},
				})
				.then(() => {
					axios
						.post(`${import.meta.env.VITE_SERVER_URL}/create-index-metadata`, {
							headers: {
								'ngrok-skip-browser-warning': 'teest',
							},
						})
						.then((res) => {
							console.log(res);
							setLoading(false);
						});
				});
		} catch (error) {
			console.log('Error:', error);
			setLoading(false);
		}
		setLoading(false);
	}
	async function handleLoadData() {
		setLoading(true);
		try {
			await axios
				.post(`${import.meta.env.VITE_SERVER_URL}/insert-metadata`, {
					headers: {
						'ngrok-skip-browser-warning': 'teest',
					},
				})
				.then(() => {
					axios
						.post(`${import.meta.env.VITE_SERVER_URL}/insert-data`, {
							headers: {
								'ngrok-skip-browser-warning': 'teest',
							},
						})
						.then((res) => {
							console.log(res);
							setLoading(false);
						})
						.catch((error) => {
							console.log('Error:', error);
							setLoading(false);
						});
				});
		} catch (error) {
			console.log('Error:', error);
			setLoading(false);
		}
	}
	async function handleDeleteData() {
		setLoading(true);
		try {
			await axios
				.delete(`${import.meta.env.VITE_SERVER_URL}/delete-index-metadata`, {
					headers: {
						'ngrok-skip-browser-warning': 'teest',
					},
				})
				.then(() => {
					axios
						.delete(`${import.meta.env.VITE_SERVER_URL}/delete-index-pdf`, {
							headers: {
								'ngrok-skip-browser-warning': 'teest',
							},
						})
						.then(() => {
							setLoading(false);
						})
						.catch((error) => {
							console.log('Error:', error);
							setLoading(false);
						});
				})
				.catch((error) => {
					console.log('Error:', error);
					setLoading(false);
				});
		} catch (error) {
			console.log('Error:', error);
			setLoading(false);
		}
	}

	

	return (
		<div className='mainContainer'>
			<header>
				<button
					className={
						'headerBtn' + ' ' + (selectedTab === 'search' && 'selected')
					}
					onClick={() => handleSelectedTab('search')}
				>
					Search
				</button>
				<button
					className={'headerBtn' + ' ' + (selectedTab === 'file' && 'selected')}
					onClick={() => handleSelectedTab('file')}
				>
					File
				</button>
			</header>
			<main>
				{selectedTab === 'search' && (
					<>
						<aside>
							<h2>Filters</h2>
							{/* gstin filter box */}
							<div className='filterBox'>
								<div
									className='filterBoxHeader'
									onClick={() => {
										if (openedFilterBox === 'gstin') setOpenedFilterBox('');
										else setOpenedFilterBox('gstin');
									}}
								>
									<h3
										className={
											openedFilterBox === 'gstin' && 'openedFilterBoxHeader'
										}
									>
										GSTIN {filteredGstin?.length}
									</h3>
									{openedFilterBox === 'gstin' ? (
										<img src='/greenArrowUp.svg' alt='arrowUp' />
									) : (
										<img src='/darkArrowDown.svg' alt='arrowDown' />
									)}
								</div>
								{openedFilterBox === 'gstin' && (
									<>
										<input
											type='text'
											name='gstin'
											id='gstin'
											placeholder='filter gstin'
											value={gstinInput}
											onChange={(e) => setGstinInput(e.target.value)}
										/>
										<div className='filters'>
											{filteredGstin?.map((gst, i) => (
												<div
													key={i}
													className={
														'filter' + ' '
														// (selectedPdfName === pdf && 'openedFilterBox')
													}
													onClick={() => selectedFilter('gstin', gst)}
												>
													<p>{gst}</p>
													{gst ? (
														<div>
															{/* <span>{0}</span> */}
															{/* {selectedPdfName === pdf ? (
												<img src='/greenArrowUp.svg' alt='arrowUp' />
											) : (
												<img src='/darkArrowDown.svg' alt='arrowDown' />
											)} */}
														</div>
													) : // <p className='unavailable'>Unavailable</p>
													null}
												</div>
											))}
										</div>
									</>
								)}
							</div>
							{/* Bank Accounts */}
							<div className='filterBox'>
								<div
									className='filterBoxHeader'
									onClick={() => {
										if (openedFilterBox === 'bank') setOpenedFilterBox('');
										else setOpenedFilterBox('bank');
									}}
								>
									<h3
										className={
											openedFilterBox === 'bank' && 'openedFilterBoxHeader'
										}
									>
										Bank Accounts {filteredBank?.length}
									</h3>
									{openedFilterBox === 'bank' ? (
										<img src='/greenArrowUp.svg' alt='arrowUp' />
									) : (
										<img src='/darkArrowDown.svg' alt='arrowDown' />
									)}
								</div>
								{openedFilterBox === 'bank' && (
									<>
										<input
											type='text'
											name='bank'
											id='bank'
											placeholder='filter bank'
											value={bankInput}
											onChange={(e) => setBankInput(e.target.value)}
										/>
										<div className='filters'>
											{filteredBank?.map((bank, i) => (
												<div
													key={i}
													className={
														'filter' + ' '
														// (selectedPdfName === pdf && 'openedFilterBox')
													}
													onClick={() => selectedFilter('bank', bank)}
												>
													<p>{bank}</p>
													{bank ? (
														<div>
															{/* <span>{0}</span> */}
															{/* {selectedPdfName === pdf ? (
												<img src='/greenArrowUp.svg' alt='arrowUp' />
											) : (
												<img src='/darkArrowDown.svg' alt='arrowDown' />
											)} */}
														</div>
													) : // <p className='unavailable'>Unavailable</p>
													null}
												</div>
											))}
										</div>
									</>
								)}
							</div>
							{/* vehicle number filter box */}
							<div className='filterBox'>
								<div
									className='filterBoxHeader'
									onClick={() => {
										if (openedFilterBox === 'vech') setOpenedFilterBox('');
										else setOpenedFilterBox('vech');
									}}
								>
									<h3
										className={
											openedFilterBox === 'vech' && 'openedFilterBoxHeader'
										}
									>
										Vechicle Numbers {filteredVehicleNum?.length}
									</h3>
									{openedFilterBox === 'vech' ? (
										<img src='/greenArrowUp.svg' alt='arrowUp' />
									) : (
										<img src='/darkArrowDown.svg' alt='arrowDown' />
									)}
								</div>
								{openedFilterBox === 'vech' && (
									<>
										<input
											type='text'
											name='vech'
											id='vech'
											placeholder='filter vech'
											value={vehicleNumInput}
											onChange={(e) => setVehicleNumInput(e.target.value)}
										/>
										<div className='filters'>
											{filteredVehicleNum?.map((vech, i) => (
												<div
													key={i}
													className={
														'filter' + ' '
														// (selectedPdfName === pdf && 'openedFilterBox')
													}
													onClick={() => selectedFilter('vehicleNum', vech)}
												>
													<p>{vech}</p>
													{vech ? (
														<div>
															{/* <span>{0}</span> */}
															{/* {selectedPdfName === pdf ? (
												<img src='/greenArrowUp.svg' alt='arrowUp' />
											) : (
												<img src='/darkArrowDown.svg' alt='arrowDown' />
											)} */}
														</div>
													) : // <p className='unavailable'>Unavailable</p>
													null}
												</div>
											))}
										</div>
									</>
								)}
							</div>
							{/* section filter box */}
							<div className='filterBox'>
								<div
									className='filterBoxHeader'
									onClick={() => {
										if (openedFilterBox === 'section') setOpenedFilterBox('');
										else setOpenedFilterBox('section');
									}}
								>
									<h3
										className={
											openedFilterBox === 'section' && 'openedFilterBoxHeader'
										}
									>
										Sections {filteredSection?.length}
									</h3>
									{openedFilterBox === 'section' ? (
										<img src='/greenArrowUp.svg' alt='arrowUp' />
									) : (
										<img src='/darkArrowDown.svg' alt='arrowDown' />
									)}
								</div>
								{openedFilterBox === 'section' && (
									<>
										<input
											type='text'
											name='section'
											id='section'
											placeholder='filter section'
											value={sectionInput}
											onChange={(e) => setSectionInput(e.target.value)}
										/>
										<div className='filters'>
											{filteredSection?.map((section, i) => (
												<div
													key={i}
													className={
														'filter' + ' '
														// (selectedPdfName === pdf && 'openedFilterBox')
													}
													onClick={() => selectedFilter('section', section)}
												>
													<p>{section}</p>
													{section ? (
														<div>
															{/* <span>{0}</span> */}
															{/* {selectedPdfName === pdf ? (
												<img src='/greenArrowUp.svg' alt='arrowUp' />
											) : (
												<img src='/darkArrowDown.svg' alt='arrowDown' />
											)} */}
														</div>
													) : // <p className='unavailable'>Unavailable</p>
													null}
												</div>
											))}
										</div>
									</>
								)}
							</div>
							{/* entities filter box */}
							<div className='filterBox'>
								<div
									className='filterBoxHeader'
									onClick={() => {
										if (openedFilterBox === 'entities') setOpenedFilterBox('');
										else setOpenedFilterBox('entities');
									}}
								>
									<h3
										className={
											openedFilterBox === 'entities' && 'openedFilterBoxHeader'
										}
									>
										Entities {filteredEntities?.length}
									</h3>
									{openedFilterBox === 'entities' ? (
										<img src='/greenArrowUp.svg' alt='arrowUp' />
									) : (
										<img src='/darkArrowDown.svg' alt='arrowDown' />
									)}
								</div>
								{openedFilterBox === 'entities' && (
									<>
										<input
											type='text'
											name='entities'
											id='entities'
											placeholder='filter entities'
											value={entitiesInput}
											onChange={(e) => setEntitiesInput(e.target.value)}
										/>
										<div className='filters'>
											{filteredEntities?.map((entity, i) => (
												<div
													key={i}
													className={
														'filter' + ' '
														// (selectedPdfName === pdf && 'openedFilterBox')
													}
													onClick={() => selectedFilter('entities', entity)}
												>
													<p>{entity}</p>
													{entity ? (
														<div>
															{/* <span>{0}</span> */}
															{/* {selectedPdfName === pdf ? (
												<img src='/greenArrowUp.svg' alt='arrowUp' />
											) : (
												<img src='/darkArrowDown.svg' alt='arrowDown' />
											)} */}
														</div>
													) : // <p className='unavailable'>Unavailable</p>
													null}
												</div>
											))}
										</div>
									</>
								)}
							</div>
							{/* recipients filter box */}
							<div className='filterBox'>
								<div
									className='filterBoxHeader'
									onClick={() => {
										if (openedFilterBox === 'recipient') setOpenedFilterBox('');
										else setOpenedFilterBox('recipient');
									}}
								>
									<h3
										className={
											openedFilterBox === 'recipient' && 'openedFilterBoxHeader'
										}
									>
										Recipients {filteredRecipients?.length}
									</h3>
									{openedFilterBox === 'recipient' ? (
										<img src='/greenArrowUp.svg' alt='arrowUp' />
									) : (
										<img src='/darkArrowDown.svg' alt='arrowDown' />
									)}
								</div>
								{openedFilterBox === 'recipient' && (
									<>
										<input
											type='text'
											name='recipient'
											id='recipient'
											placeholder='filter recipient'
											value={recipientsInput}
											onChange={(e) => setRecipientsInput(e.target.value)}
										/>
										<div className='filters'>
											{filteredRecipients?.map((recipient, i) => (
												<div
													key={i}
													className={
														'filter' + ' '
														// (selectedPdfName === pdf && 'openedFilterBox')
													}
													onClick={() =>
														selectedFilter('recipients', recipient)
													}
												>
													<p>{recipient}</p>
													{recipient ? (
														<div>
															{/* <span>{0}</span> */}
															{/* {selectedPdfName === pdf ? (
												<img src='/greenArrowUp.svg' alt='arrowUp' />
											) : (
												<img src='/darkArrowDown.svg' alt='arrowDown' />
											)} */}
														</div>
													) : // <p className='unavailable'>Unavailable</p>
													null}
												</div>
											))}
										</div>
									</>
								)}
							</div>
							{/* suppliers filter box */}
							<div className='filterBox'>
								<div
									className='filterBoxHeader'
									onClick={() => {
										if (openedFilterBox === 'supplier') setOpenedFilterBox('');
										else setOpenedFilterBox('supplier');
									}}
								>
									<h3
										className={
											openedFilterBox === 'supplier' && 'openedFilterBoxHeader'
										}
									>
										Suppliers {filteredSuppliers?.length}
									</h3>
									{openedFilterBox === 'supplier' ? (
										<img src='/greenArrowUp.svg' alt='arrowUp' />
									) : (
										<img src='/darkArrowDown.svg' alt='arrowDown' />
									)}
								</div>
								{openedFilterBox === 'supplier' && (
									<>
										<input
											type='text'
											name='supplier'
											id='supplier'
											placeholder='filter supplier'
											value={suppliersInput}
											onChange={(e) => setSuppliersInput(e.target.value)}
										/>
										<div className='filters'>
											{filteredSuppliers?.map((supplier, i) => (
												<div
													key={i}
													className={
														'filter' + ' '
														// (selectedPdfName === pdf && 'openedFilterBox')
													}
													onClick={() => selectedFilter('suppliers', supplier)}
												>
													<p>{supplier}</p>
													{supplier ? (
														<div>
															{/* <span>{0}</span> */}
															{/* {selectedPdfName === pdf ? (
												<img src='/greenArrowUp.svg' alt='arrowUp' />
											) : (
												<img src='/darkArrowDown.svg' alt='arrowDown' />
											)} */}
														</div>
													) : // <p className='unavailable'>Unavailable</p>
													null}
												</div>
											))}
										</div>
									</>
								)}
							</div>
						</aside>

						<section>
							<form onSubmit={search}>
								<input
									type='text'
									required
									minLength={2}
									placeholder='Search'
									value={inputValue}
									onChange={handleInputChange}
								/>
								<img
									src='/cross.svg'
									alt='clear'
									onClick={() => clearEverything(true)}
								/>
								<div>
									<button className='searchBtn'>Search</button>
								</div>
							</form>
							<figure className='sortByContainer'>
								<div className='filterContainer'>
									{selectedFilters.gstin && (
										<div className='sortBy'>
											<img
												src='/cross.svg'
												alt='cross'
												onClick={() => {
													setSelectedFilters((prev) => ({
														...prev,
														gstin: '',
													}));
												}}
											/>
											<p className='sortByText'>GSTIN</p>
											<p className='sortBySubText'>{selectedFilters.gstin}</p>
										</div>
									)}
									{selectedFilters.bank && (
										<div className='sortBy'>
											<img
												src='/cross.svg'
												alt='cross'
												onClick={() => {
													setSelectedFilters((prev) => ({ ...prev, bank: '' }));
												}}
											/>
											<p className='sortByText'>Bank</p>
											<p className='sortBySubText'>{selectedFilters.bank}</p>
										</div>
									)}
									{selectedFilters.vehicleNum && (
										<div className='sortBy'>
											<img
												src='/cross.svg'
												alt='cross'
												onClick={() => {
													setSelectedFilters((prev) => ({
														...prev,
														vehicleNum: '',
													}));
												}}
											/>
											<p className='sortByText'>Vehicle Number</p>
											<p className='sortBySubText'>
												{selectedFilters.vehicleNum}
											</p>
										</div>
									)}
									{selectedFilters.section && (
										<div className='sortBy'>
											<img
												src='/cross.svg'
												alt='cross'
												onClick={() => {
													setSelectedFilters((prev) => ({
														...prev,
														section: '',
													}));
												}}
											/>
											<p className='sortByText'>Section</p>
											<p className='sortBySubText'>{selectedFilters.section}</p>
										</div>
									)}
									{selectedFilters.entities && (
										<div className='sortBy'>
											<img
												src='/cross.svg'
												alt='cross'
												onClick={() => {
													setSelectedFilters((prev) => ({
														...prev,
														entities: '',
													}));
												}}
											/>
											<p className='sortByText'>Entities</p>
											<p className='sortBySubText'>
												{selectedFilters.entities}
											</p>
										</div>
									)}
									{selectedFilters.recipients && (
										<div className='sortBy'>
											<img
												src='/cross.svg'
												alt='cross'
												onClick={() => {
													setSelectedFilters((prev) => ({
														...prev,
														recipients: '',
													}));
												}}
											/>
											<p className='sortByText'>Recipients</p>
											<p className='sortBySubText'>
												{selectedFilters.recipients}
											</p>
										</div>
									)}
									{selectedFilters.suppliers && (
										<div className='sortBy'>
											<img
												src='/cross.svg'
												alt='cross'
												onClick={() => {
													setSelectedFilters((prev) => ({
														...prev,
														suppliers: '',
													}));
												}}
											/>
											<p className='sortByText'>Suppliers</p>
											<p className='sortBySubText'>
												{selectedFilters.suppliers}
											</p>
										</div>
									)}
									{!selectedFilters.gstin &&
										!selectedFilters.bank &&
										!selectedFilters.vehicleNum &&
										!selectedFilters.section &&
										!selectedFilters.entities &&
										!selectedFilters.recipients &&
										!selectedFilters.suppliers && (
											<div className='sortBy'>
												<p className='sortByText'>No Filters</p>
												<p className='sortBySubText'></p>
											</div>
										)}
								</div>
								<div className='sortBy'>
									<p className='sortByText'>Order By :</p>
									<select
										name='sortBy'
										id='sortBy'
										value={sortBy}
										onChange={(e) => handleSortBy(e)}
									>
										<option value='relevance'>Relevance</option>
										<option value='page_number'>Page Number</option>
										<option value='section_number'>Section Number</option>
									</select>
								</div>
							</figure>
							{/* <div className='loginFilter'>
						<input type='checkbox' name='checkbox' id='checkbox' />
						<span>Show only subscribe content login to enable this filter</span>
					</div> */}
							<h2>Results {filteredDocs?.length}</h2>
							{loadBtns ? (
								<div>
									<button onClick={handleCreateTables} disabled={loading}>
										Create Tables
									</button>
									<button onClick={handleLoadData} disabled={loading}>
										Load Data
									</button>
									<button onClick={handleDeleteData} disabled={loading}>
										Delete Tables
									</button>
								</div>
							) : (
								<div className='results'>
									{filteredDocs.map((doc) => {
										return (
											<div className='result' key={doc?.id}>
												{doc?.file_type === 'pdf' && (
													<IconFileTypePdf
														stroke={2}
														color={'#2c4b5f'}
														onClick={() => {
															if (doc?.file_type === 'pdf') {
																handleFetchPDF(doc?.file_name, doc?.page_number);
																setSelectedTab('file');
															} else if (doc?.file_type === 'excel') {
																handleDownloadExcel(doc?.file_name);
															}
														}}
													/>
												)}
												{doc?.file_type === 'excel' && (
													<IconFileTypeExcel
														stroke={2}
														color={'#2c4b5f'}
														onClick={() => {
															if (doc?.file_type === 'pdf') {
																handleFetchPDF(doc?.file_name, doc?.page_number);
																setSelectedTab('file');
															} else if (doc?.file_type === 'excel') {
																handleDownloadExcel(doc?.file_name);
															}
														}}
													/>
												)}

												<div className='resultHeader'>
													<p className='sortByText'>
														<span>File Name</span>
														{doc?.file_name}
													</p>
													{doc?.file_type === 'pdf' ? (
														<p className='sortByText'>
															<span>Page Number</span>
															{doc?.page_number}
														</p>
													) : (
														<p className='sortByText'>
															<span>Row Number</span>
															{doc?.page_number}
														</p>
													)}
													{doc?.file_type === 'pdf' && (
														<p className='sortByText'>
															<span>Page Section Number</span>
															{doc?.section_number}
														</p>
													)}
												</div>
												{/* {metaData
										.filter((meta) => meta.pdf_name === doc.pdf_name)
										.map((meta) => {
											return (
												<div className='metaDataContainer' key={meta._source}>
													<div className='metaData'>
														<p className='metaDataText'>Date: </p>
														<p className='metaDataSubText'>{meta.date}</p>
													</div>
													<div className='metaData'>
														<p className='metaDataText'>City: </p>
														<p className='metaDataSubText'>{meta.city}</p>
													</div>
													<div className='metaData'>
														<p className='metaDataText'>From the Course:</p>
														<p className='metaDataSubText'>{meta.course}</p>
													</div>
												</div>
											);
										})} */}
												{/* <div className='metaDataContainer'>
										<div className='metaData'>
											<p className='metaDataText'>Date: </p>
											<p className='metaDataSubText'>Thursday, Apr 24, 2024</p>
										</div>
										<div className='metaData'>
											<p className='metaDataText'>City: </p>
											<p className='metaDataSubText'>Delhi</p>
										</div>
										<div className='metaData'>
											<p className='metaDataText'>From the Course:</p>
											<p className='metaDataSubText'>
												Employment Law Conference
											</p>
										</div>
									</div> */}
												<div
													className='text'
													dangerouslySetInnerHTML={{
														__html: doc?._highlight?.section_content?.[0],
													}}
												></div>
											</div>
										);
									})}
								</div>
							)}
						</section>
					</>
				)}
				{selectedTab === 'file' && pdfBlobUrl && (
					<div className='fileContainer'>
						<iframe
							src={`${pdfBlobUrl}`}
							// src={pdfBlobUrl}
							title='PDF Viewer'
							width='100%'
							height='100%'
						></iframe>
					</div>
				)}
			</main>
		</div>
	);
}

export default App;

import React from 'react';
import ReactDOM from 'react-dom';
import styled from "styled-components";
import './index.css';

import Ergogen from './Ergogen';
import ConfigContextProvider from "./context/ConfigContext";
import {LangProvider} from "./i18n";
import Absolem from "./examples/absolem";

const AppContainer = styled.div`
  display: flex;
  flex-direction: column;
  color: #FFFFFF;
  height: 100%;
  width: 100%;
`;

ReactDOM.render(
  <React.StrictMode>
      <>
          <AppContainer>
              <LangProvider>
              <ConfigContextProvider initialInput={Absolem.value}>
                <Ergogen />
              </ConfigContextProvider>
              </LangProvider>
          </AppContainer>
      </>
  </React.StrictMode>,
  document.getElementById('root')
);
import './styles/variables.css';
import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, App as AntdApp } from 'antd';
import AOS from 'aos';
import 'aos/dist/aos.css';

// Premium E-Learning Theme - Override Ant Design defaults
// Primary: Indigo | Secondary: Emerald | Accent: Amber
const themeConfig = {
  token: {
    // Primary color - Indigo (Modern & Professional)
    colorPrimary: 'rgb(99, 102, 241)',
    colorPrimaryHover: 'rgb(129, 140, 248)',
    colorPrimaryActive: 'rgb(79, 70, 229)',
    colorPrimaryBg: 'rgba(99, 102, 241, 0.1)',
    colorPrimaryBgHover: 'rgba(99, 102, 241, 0.15)',
    colorPrimaryBorder: 'rgb(99, 102, 241)',
    colorPrimaryBorderHover: 'rgb(129, 140, 248)',
    colorPrimaryText: 'rgb(99, 102, 241)',
    colorPrimaryTextHover: 'rgb(129, 140, 248)',
    colorPrimaryTextActive: 'rgb(79, 70, 229)',

    // Link colors
    colorLink: 'rgb(99, 102, 241)',
    colorLinkHover: 'rgb(16, 185, 129)',
    colorLinkActive: 'rgb(79, 70, 229)',

    // Info color - use primary indigo
    colorInfo: 'rgb(99, 102, 241)',
    colorInfoBg: 'rgba(99, 102, 241, 0.1)',
    colorInfoBorder: 'rgba(99, 102, 241, 0.3)',

    // Border radius
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,

    // Font
    fontFamily: "'Inter', 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  components: {
    Button: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
      colorPrimaryActive: 'rgb(79, 70, 229)',
      algorithm: true,
    },
    Tabs: {
      colorPrimary: 'rgb(99, 102, 241)',
      inkBarColor: 'rgb(99, 102, 241)',
    },
    Menu: {
      colorPrimary: 'rgb(99, 102, 241)',
      itemSelectedBg: 'rgba(99, 102, 241, 0.1)',
      itemSelectedColor: 'rgb(99, 102, 241)',
    },
    Progress: {
      colorSuccess: 'rgb(16, 185, 129)',
      defaultColor: 'rgb(99, 102, 241)',
    },
    Switch: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
    },
    Checkbox: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
    },
    Radio: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
    },
    Input: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
      activeBorderColor: 'rgb(99, 102, 241)',
      hoverBorderColor: 'rgb(16, 185, 129)',
    },
    Select: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
    },
    DatePicker: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
    },
    Slider: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryBorderHover: 'rgb(16, 185, 129)',
    },
    Tag: {
      colorPrimary: 'rgb(99, 102, 241)',
    },
    Pagination: {
      colorPrimary: 'rgb(99, 102, 241)',
      colorPrimaryHover: 'rgb(129, 140, 248)',
    },
    Steps: {
      colorPrimary: 'rgb(99, 102, 241)',
    },
    Timeline: {
      colorPrimary: 'rgb(99, 102, 241)',
    },
    Spin: {
      colorPrimary: 'rgb(99, 102, 241)',
    },
  },
};

// Initialize AOS (Animate On Scroll)
const AppWithAOS = () => {
  useEffect(() => {
    AOS.init({
      duration: 800,
      easing: 'ease-in-out',
      once: true,
      offset: 100,
      delay: 0,
    });
  }, []);

  return <App />;
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider theme={themeConfig}>
        <AntdApp>
          <AppWithAOS />
        </AntdApp>
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>,
);








